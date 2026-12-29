import { describe, expect, test } from "bun:test";
import { parseEvolutionWebhook } from "./evolution-webhook";

describe("parseEvolutionWebhook", () => {
  test("reads an inbound text message", () => {
    expect(
      parseEvolutionWebhook({
        event: "messages.upsert",
        data: {
          key: {
            id: "ABC",
            fromMe: false,
            remoteJid: "593999000111@s.whatsapp.net",
          },
          message: { conversation: "Hola" },
        },
      }),
    ).toEqual([
      {
        providerMessageId: "ABC",
        phone: "593999000111",
        text: "Hola",
        media: undefined,
      },
    ]);
  });

  test("reads an inbound receipt image", () => {
    expect(
      parseEvolutionWebhook({
        event: "MESSAGES_UPSERT",
        data: {
          key: {
            id: "IMG1",
            remoteJid: "593999000111@s.whatsapp.net",
          },
          message: { imageMessage: { mimetype: "image/jpeg" } },
        },
      }),
    ).toEqual([
      {
        providerMessageId: "IMG1",
        phone: "593999000111",
        text: undefined,
        media: { mimeType: "image/jpeg" },
      },
    ]);
  });

  test("ignores messages sent by the raffle number", () => {
    expect(
      parseEvolutionWebhook({
        event: "messages.upsert",
        data: {
          key: {
            id: "OUT1",
            fromMe: true,
            remoteJid: "593999000111@s.whatsapp.net",
          },
          message: { conversation: "Hola" },
        },
      }),
    ).toEqual([]);
  });
});
