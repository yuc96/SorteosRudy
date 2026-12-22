import { verifyPublicTicket } from "@/composition/commerce";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  const publicId = new URL(request.url).searchParams.get("t") ?? "";
  const result = await verifyPublicTicket(publicId);
  const wantsJson = request.headers.get("accept")?.includes("application/json");

  if (wantsJson) {
    return Response.json(result);
  }

  const body = result.valid
    ? result.winner
      ? `Boleto ${result.number} de ${result.customerName} es ganador.`
      : `Boleto ${result.number} es válido y no figura como ganador.`
    : "Este código no corresponde a un boleto.";

  return new Response(`<!doctype html><html lang="es"><body><main><h1>Verificación</h1><p>${body}</p></main></body></html>`, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
