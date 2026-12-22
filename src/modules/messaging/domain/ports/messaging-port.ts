export type InboundMedia = {
  id: string;
  mimeType: string;
  fileName?: string;
};

export type InboundMessage = {
  providerMessageId: string;
  phone: string;
  fromMe: boolean;
  text?: string;
  media?: InboundMedia;
};

export type LinkButtonMessage = {
  body: string;
  buttonTitle: string;
  url: string;
};

export type DocumentMessage = {
  bytes: Uint8Array;
  mimeType: string;
  filename: string;
  caption?: string;
};

export interface MessagingPort {
  sendText(to: string, body: string): Promise<void>;
  sendLinkButton(to: string, message: LinkButtonMessage): Promise<void>;
  sendDocument(to: string, document: DocumentMessage): Promise<void>;
  downloadMedia(mediaId: string): Promise<{ bytes: Uint8Array; mimeType: string }>;
}
