export interface InboundMessageRepository {
  remember(providerMessageId: string, receivedAt: Date): Promise<boolean>;
}
