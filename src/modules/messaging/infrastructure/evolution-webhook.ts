export type EvolutionInboundEvent = {
  providerMessageId: string;
  phone: string;
  text?: string;
  media?: {
    mimeType: string;
  };
};

type EvolutionMessageContent = {
  conversation?: string;
  extendedTextMessage?: { text?: string };
  imageMessage?: { mimetype?: string };
  documentMessage?: { mimetype?: string };
  documentWithCaptionMessage?: {
    message?: {
      documentMessage?: { mimetype?: string };
    };
  };
};

type EvolutionMessageData = {
  key?: {
    id?: string;
    fromMe?: boolean;
    remoteJid?: string;
  };
  message?: EvolutionMessageContent;
  messageType?: string;
};

export type EvolutionWebhookPayload = {
  event?: string;
  data?: EvolutionMessageData | EvolutionMessageData[];
};

function phoneFromJid(remoteJid: string | undefined): string {
  if (!remoteJid || remoteJid.endsWith("@g.us")) {
    return "";
  }
  return remoteJid.split("@")[0] ?? "";
}

function textFromMessage(message: EvolutionMessageContent | undefined): string | undefined {
  const text = message?.conversation ?? message?.extendedTextMessage?.text;
  return text?.trim() ? text : undefined;
}

function mediaFromMessage(
  message: EvolutionMessageContent | undefined,
): { mimeType: string } | undefined {
  if (message?.imageMessage) {
    return { mimeType: message.imageMessage.mimetype ?? "image/jpeg" };
  }

  const document =
    message?.documentMessage ?? message?.documentWithCaptionMessage?.message?.documentMessage;
  if (document) {
    return { mimeType: document.mimetype ?? "application/pdf" };
  }

  return undefined;
}

function parseMessage(data: EvolutionMessageData): EvolutionInboundEvent | null {
  const providerMessageId = data.key?.id;
  const phone = phoneFromJid(data.key?.remoteJid);
  if (!providerMessageId || data.key?.fromMe || !phone) {
    return null;
  }

  const media = mediaFromMessage(data.message);
  const text = textFromMessage(data.message);
  if (!media && !text) {
    return null;
  }

  return {
    providerMessageId,
    phone,
    text,
    media,
  };
}

export function parseEvolutionWebhook(payload: EvolutionWebhookPayload): EvolutionInboundEvent[] {
  const event = payload.event?.toLowerCase().replace(/_/g, ".");
  if (event && event !== "messages.upsert") {
    return [];
  }

  const items = Array.isArray(payload.data) ? payload.data : payload.data ? [payload.data] : [];
  return items.flatMap((item) => {
    const parsed = parseMessage(item);
    return parsed ? [parsed] : [];
  });
}
