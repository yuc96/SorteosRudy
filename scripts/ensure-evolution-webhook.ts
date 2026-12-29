export {};

const baseUrl = process.env.EVOLUTION_BASE_URL;
const apiKey = process.env.EVOLUTION_API_KEY;
const instance = process.env.EVOLUTION_INSTANCE ?? "sorteos";
const webhookUrl = process.env.EVOLUTION_WEBHOOK_URL;
const webhookSecret = process.env.EVOLUTION_WEBHOOK_SECRET;

if (!baseUrl || !apiKey || !webhookUrl || !webhookSecret) {
  throw new Error("Missing Evolution webhook configuration");
}

const headers = {
  apikey: apiKey,
  "Content-Type": "application/json",
};

async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...headers, ...(init?.headers ?? {}) },
  });
  const body = await response.text();
  return { ok: response.ok, status: response.status, body };
}

const existing = await request(`/instance/connectionState/${instance}`);
if (!existing.ok) {
  const created = await request("/instance/create", {
    method: "POST",
    body: JSON.stringify({
      instanceName: instance,
      qrcode: true,
      integration: "WHATSAPP-BAILEYS",
    }),
  });
  if (!created.ok) {
    throw new Error(`Could not create instance ${instance}: ${created.status} ${created.body}`);
  }
}

const webhook = await request(`/webhook/set/${instance}`, {
  method: "POST",
  body: JSON.stringify({
    webhook: {
      enabled: true,
      url: webhookUrl,
      byEvents: false,
      base64: false,
      events: ["MESSAGES_UPSERT"],
      headers: {
        "x-webhook-secret": webhookSecret,
      },
    },
  }),
});

if (!webhook.ok) {
  throw new Error(`Could not set webhook: ${webhook.status} ${webhook.body}`);
}

console.info(`Webhook listo para ${instance}`);
