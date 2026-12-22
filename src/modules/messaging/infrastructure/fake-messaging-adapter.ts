import type {
  DocumentMessage,
  LinkButtonMessage,
  MessagingPort,
} from "@/modules/messaging/domain/ports/messaging-port";

export class FakeMessagingAdapter implements MessagingPort {
  readonly sent: Array<{ to: string; body: string }> = [];
  readonly buttons: Array<{ to: string; message: LinkButtonMessage }> = [];
  readonly documents: Array<{ to: string; document: DocumentMessage }> = [];

  async sendText(to: string, body: string): Promise<void> {
    this.sent.push({ to, body });
  }

  async sendLinkButton(to: string, message: LinkButtonMessage): Promise<void> {
    this.buttons.push({ to, message });
  }

  async sendDocument(to: string, document: DocumentMessage): Promise<void> {
    this.documents.push({ to, document });
  }

  async downloadMedia(): Promise<{ bytes: Uint8Array; mimeType: string }> {
    return { bytes: new Uint8Array([1, 2, 3]), mimeType: "image/jpeg" };
  }
}
