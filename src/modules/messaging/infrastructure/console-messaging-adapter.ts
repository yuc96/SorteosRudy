import type {
  DocumentMessage,
  LinkButtonMessage,
  MessagingPort,
} from "@/modules/messaging/domain/ports/messaging-port";

export class ConsoleMessagingAdapter implements MessagingPort {
  async sendText(to: string, body: string): Promise<void> {
    console.info(`[whatsapp:demo] to=${to}\n${body}`);
  }

  async sendLinkButton(to: string, message: LinkButtonMessage): Promise<void> {
    console.info(`[whatsapp:demo] to=${to}\n${message.body}\n[${message.buttonTitle}] ${message.url}`);
  }

  async sendDocument(to: string, document: DocumentMessage): Promise<void> {
    console.info(
      `[whatsapp:demo] to=${to} document=${document.filename} bytes=${document.bytes.byteLength}`,
    );
  }

  async downloadMedia(): Promise<{ bytes: Uint8Array; mimeType: string }> {
    return { bytes: new Uint8Array(), mimeType: "application/octet-stream" };
  }
}
