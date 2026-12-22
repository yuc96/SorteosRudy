import { afterEach, describe, expect, test } from "bun:test";
import { WhapiMessagingAdapter } from "./whapi-messaging-adapter";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("WhapiMessagingAdapter", () => {
  test("sends the purchase link as a URL button", async () => {
    process.env.WHAPI_BASE_URL = "https://gate.whapi.cloud";
    process.env.WHAPI_TOKEN = "test-token";
    const calls: Array<{ url: string; body: unknown }> = [];

    globalThis.fetch = (async (input, init) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? "{}")),
      });
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    await new WhapiMessagingAdapter().sendLinkButton("593999000111", {
      body: "Para comprar boletos, pulsa el botón y completa tus datos.",
      buttonTitle: "Comprar boletos",
      url: "https://example.test/r/token",
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("https://gate.whapi.cloud/messages/interactive");
    expect(calls[0]?.body).toEqual({
      to: "593999000111",
      type: "button",
      body: { text: "Para comprar boletos, pulsa el botón y completa tus datos." },
      action: {
        buttons: [
          {
            type: "url",
            title: "Comprar boletos",
            id: "buy-tickets",
            url: "https://example.test/r/token",
          },
        ],
      },
    });
  });

  test("sends a ticket PDF as a document", async () => {
    process.env.WHAPI_BASE_URL = "https://gate.whapi.cloud";
    process.env.WHAPI_TOKEN = "test-token";
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];

    globalThis.fetch = (async (input, init) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
      });
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    await new WhapiMessagingAdapter().sendDocument("593999000111", {
      bytes,
      mimeType: "application/pdf",
      filename: "sorteo-navidad-boletos.pdf",
      caption: "Tus boletos",
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("https://gate.whapi.cloud/messages/document");
    expect(calls[0]?.body).toEqual({
      to: "593999000111",
      media: `data:application/pdf;name=sorteo-navidad-boletos.pdf;base64,${Buffer.from(bytes).toString("base64")}`,
      mime_type: "application/pdf",
      filename: "sorteo-navidad-boletos.pdf",
      caption: "Tus boletos",
    });
  });
});
