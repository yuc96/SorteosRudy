import type {
  DocumentMessage,
  LinkButtonMessage,
  MessagingPort,
} from "@/modules/messaging/domain/ports/messaging-port";
import { requireEnv } from "@/shared/infrastructure/env";

export class WhapiMessagingAdapter implements MessagingPort {
  async sendText(to: string, body: string): Promise<void> {
    const response = await fetch(`${requireEnv("WHAPI_BASE_URL")}/messages/text`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${requireEnv("WHAPI_TOKEN")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ to, body }),
    });

    if (!response.ok) {
      throw new Error(`Whapi sendText failed with ${response.status}`);
    }
  }

  async sendLinkButton(to: string, message: LinkButtonMessage): Promise<void> {
    const response = await fetch(`${requireEnv("WHAPI_BASE_URL")}/messages/interactive`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${requireEnv("WHAPI_TOKEN")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to,
        type: "button",
        body: { text: message.body },
        action: {
          buttons: [
            {
              type: "url",
              title: message.buttonTitle,
              id: "buy-tickets",
              url: message.url,
            },
          ],
        },
      }),
    });

    if (response.ok) {
      return;
    }

    console.error(`Whapi sendLinkButton failed with ${response.status}`);
    await this.sendText(to, `${message.body}\n${message.url}`);
  }

  async sendDocument(to: string, document: DocumentMessage): Promise<void> {
    const response = await fetch(`${requireEnv("WHAPI_BASE_URL")}/messages/document`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${requireEnv("WHAPI_TOKEN")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to,
        media: `data:${document.mimeType};name=${document.filename};base64,${Buffer.from(document.bytes).toString("base64")}`,
        mime_type: document.mimeType,
        filename: document.filename,
        caption: document.caption,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error(`Whapi sendDocument failed with ${response.status}: ${detail}`);
      throw new Error(`Whapi sendDocument failed with ${response.status}`);
    }
  }

  async downloadMedia(mediaId: string): Promise<{ bytes: Uint8Array; mimeType: string }> {
    const response = await fetch(`${requireEnv("WHAPI_BASE_URL")}/media/${mediaId}`, {
      headers: {
        Authorization: `Bearer ${requireEnv("WHAPI_TOKEN")}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Whapi downloadMedia failed with ${response.status}`);
    }

    return {
      bytes: new Uint8Array(await response.arrayBuffer()),
      mimeType: response.headers.get("content-type") ?? "application/octet-stream",
    };
  }
}
