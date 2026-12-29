import type {
  DocumentMessage,
  LinkButtonMessage,
  MessagingPort,
} from "@/modules/messaging/domain/ports/messaging-port";
import { optionalEnv, requireEnv } from "@/shared/infrastructure/env";

type EvolutionMediaResponse = {
  base64?: string;
  mimetype?: string;
  mimeType?: string;
};

export class EvolutionMessagingAdapter implements MessagingPort {
  async sendText(to: string, body: string): Promise<void> {
    const response = await this.post(`/message/sendText/${this.instance()}`, {
      number: to,
      text: body,
    });

    if (!response.ok) {
      throw new Error(`Evolution sendText failed with ${response.status}`);
    }
  }

  async sendLinkButton(to: string, message: LinkButtonMessage): Promise<void> {
    const response = await this.post(`/message/sendButtons/${this.instance()}`, {
      number: to,
      title: message.buttonTitle,
      description: message.body,
      buttons: [
        {
          type: "url",
          displayText: message.buttonTitle,
          url: message.url,
        },
      ],
    });

    if (response.ok) {
      return;
    }

    console.error(`Evolution sendLinkButton failed with ${response.status}`);
    await this.sendText(to, `${message.body}\n${message.url}`);
  }

  async sendDocument(to: string, document: DocumentMessage): Promise<void> {
    const response = await this.post(`/message/sendMedia/${this.instance()}`, {
      number: to,
      mediatype: "document",
      mimetype: document.mimeType,
      fileName: document.filename,
      caption: document.caption,
      media: Buffer.from(document.bytes).toString("base64"),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error(`Evolution sendDocument failed with ${response.status}: ${detail}`);
      throw new Error(`Evolution sendDocument failed with ${response.status}`);
    }
  }

  async downloadMedia(mediaId: string): Promise<{ bytes: Uint8Array; mimeType: string }> {
    const response = await this.post(`/chat/getBase64FromMediaMessage/${this.instance()}`, {
      message: { key: { id: mediaId } },
      convertToMp4: false,
    });

    if (!response.ok) {
      throw new Error(`Evolution downloadMedia failed with ${response.status}`);
    }

    const payload = (await response.json()) as EvolutionMediaResponse;
    if (!payload.base64) {
      throw new Error("Evolution downloadMedia returned no media");
    }

    return {
      bytes: Uint8Array.from(Buffer.from(payload.base64, "base64")),
      mimeType: payload.mimetype ?? payload.mimeType ?? "application/octet-stream",
    };
  }

  private instance(): string {
    return requireEnv("EVOLUTION_INSTANCE");
  }

  private post(path: string, body: unknown): Promise<Response> {
    return fetch(`${requireEnv("EVOLUTION_BASE_URL")}${path}`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(body),
    });
  }

  private headers(): Record<string, string> {
    const headers: Record<string, string> = {
      apikey: requireEnv("EVOLUTION_API_KEY"),
      "Content-Type": "application/json",
    };
    const panelUser = optionalEnv("EVOLUTION_PANEL_USER");
    const panelPassword = optionalEnv("EVOLUTION_PANEL_PASSWORD");

    if (panelUser && panelPassword) {
      headers.Authorization = `Basic ${Buffer.from(`${panelUser}:${panelPassword}`).toString("base64")}`;
    }

    return headers;
  }
}
