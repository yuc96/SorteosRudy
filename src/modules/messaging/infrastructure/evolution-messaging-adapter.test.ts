import { afterEach, describe, expect, test } from "bun:test";
import { EvolutionMessagingAdapter } from "./evolution-messaging-adapter";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function stubEnv() {
  process.env.EVOLUTION_BASE_URL = "http://evolution.test";
  process.env.EVOLUTION_API_KEY = "test-key";
  process.env.EVOLUTION_INSTANCE = "sorteos";
  delete process.env.EVOLUTION_PANEL_USER;
  delete process.env.EVOLUTION_PANEL_PASSWORD;
}

describe("EvolutionMessagingAdapter", () => {
  test("sends the purchase link as a URL button", async () => {
    stubEnv();
    const calls: Array<{ url: string; headers: HeadersInit | undefined; body: unknown }> = [];

    globalThis.fetch = (async (input, init) => {
      calls.push({
        url: String(input),
        headers: init?.headers,
        body: JSON.parse(String(init?.body ?? "{}")),
      });
      return new Response("{}", { status: 201 });
    }) as typeof fetch;

    await new EvolutionMessagingAdapter().sendLinkButton("593999000111", {
      body: "Para comprar boletos, pulsa el botón y completa tus datos.",
      buttonTitle: "Comprar boletos",
      url: "https://example.test/r/token",
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("http://evolution.test/message/sendButtons/sorteos");
    expect(calls[0]?.body).toEqual({
      number: "593999000111",
      title: "Comprar boletos",
      description: "Para comprar boletos, pulsa el botón y completa tus datos.",
      buttons: [
        {
          type: "url",
          displayText: "Comprar boletos",
          url: "https://example.test/r/token",
        },
      ],
    });
  });

  test("falls back to text when the URL button fails", async () => {
    stubEnv();
    const calls: string[] = [];

    globalThis.fetch = (async (input) => {
      calls.push(String(input));
      if (String(input).includes("/message/sendButtons/")) {
        return new Response("no buttons", { status: 400 });
      }
      return new Response("{}", { status: 201 });
    }) as typeof fetch;

    await new EvolutionMessagingAdapter().sendLinkButton("593999000111", {
      body: "Para comprar boletos, pulsa el botón y completa tus datos.",
      buttonTitle: "Comprar boletos",
      url: "https://example.test/r/token",
    });

    expect(calls).toEqual([
      "http://evolution.test/message/sendButtons/sorteos",
      "http://evolution.test/message/sendText/sorteos",
    ]);
  });

  test("sends a ticket PDF as a document", async () => {
    stubEnv();
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];

    globalThis.fetch = (async (input, init) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
      });
      return new Response("{}", { status: 201 });
    }) as typeof fetch;

    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    await new EvolutionMessagingAdapter().sendDocument("593999000111", {
      bytes,
      mimeType: "application/pdf",
      filename: "sorteo-navidad-boletos.pdf",
      caption: "Tus boletos",
    });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("http://evolution.test/message/sendMedia/sorteos");
    expect(calls[0]?.body).toEqual({
      number: "593999000111",
      mediatype: "document",
      mimetype: "application/pdf",
      fileName: "sorteo-navidad-boletos.pdf",
      caption: "Tus boletos",
      media: Buffer.from(bytes).toString("base64"),
    });
  });

  test("downloads inbound media as base64", async () => {
    stubEnv();
    const bytes = new Uint8Array([0xff, 0xd8, 0xff]);

    globalThis.fetch = (async () =>
      Response.json({
        base64: Buffer.from(bytes).toString("base64"),
        mimetype: "image/jpeg",
      })) as unknown as typeof fetch;

    const downloaded = await new EvolutionMessagingAdapter().downloadMedia("MSG123");
    expect(downloaded.mimeType).toBe("image/jpeg");
    expect(Array.from(downloaded.bytes)).toEqual(Array.from(bytes));
  });

  test("sends Caddy basic auth when the panel credentials are set", async () => {
    stubEnv();
    process.env.EVOLUTION_PANEL_USER = "whatsapp";
    process.env.EVOLUTION_PANEL_PASSWORD = "panel-secret";
    const calls: Array<HeadersInit | undefined> = [];

    globalThis.fetch = (async (_input, init) => {
      calls.push(init?.headers);
      return new Response("{}", { status: 201 });
    }) as typeof fetch;

    await new EvolutionMessagingAdapter().sendText("593999000111", "hola");

    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual({
      apikey: "test-key",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from("whatsapp:panel-secret").toString("base64")}`,
    });
  });
});
