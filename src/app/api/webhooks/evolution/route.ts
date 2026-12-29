import {
  evolutionWebhookSecretMatches,
  handleEvolutionWebhook,
} from "@/composition/commerce";

export async function POST(request: Request) {
  if (!evolutionWebhookSecretMatches(request.headers.get("x-webhook-secret"))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  await handleEvolutionWebhook(await request.json());
  return Response.json({ ok: true });
}
