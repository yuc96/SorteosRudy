import { handleInboundMedia, handleInboundText, webhookSecretMatches } from "@/composition/commerce";

type WhapiMessage = {
  id?: string;
  from_me?: boolean;
  from?: string;
  chat_id?: string;
  type?: string;
  text?: { body?: string };
  image?: { id?: string; mime_type?: string };
  document?: { id?: string; mime_type?: string };
};

export async function POST(request: Request) {
  if (!webhookSecretMatches(request.headers.get("x-webhook-secret"))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = (await request.json()) as { messages?: WhapiMessage[] };

  for (const message of payload.messages ?? []) {
    if (!message.id || message.from_me) {
      continue;
    }

    const phone = message.from ?? message.chat_id ?? "";
    if (message.type === "text") {
      await handleInboundText(phone, message.id, message.text?.body ?? "");
    }

    const media = message.image ?? message.document;
    if (media?.id) {
      await handleInboundMedia({
        phoneRaw: phone,
        providerMessageId: message.id,
        mediaId: media.id,
        mimeType: media.mime_type ?? "application/octet-stream",
      });
    }
  }

  return Response.json({ ok: true });
}
