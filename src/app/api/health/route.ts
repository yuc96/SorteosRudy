import { connection } from "next/server";
import { makeCheckHealth } from "@/composition/health";
import { ConfigurationError } from "@/shared/domain/errors";

export async function GET() {
  await connection();

  try {
    const status = await makeCheckHealth().execute();

    return Response.json(
      {
        state: status.state,
        mongo: status.mongo,
        checkedAt: status.checkedAt.toISOString(),
      },
      { status: status.state === "ok" ? 200 : 503 },
    );
  } catch (error) {
    const message =
      error instanceof ConfigurationError
        ? error.message
        : "Health check failed";

    return Response.json({ state: "degraded", message }, { status: 503 });
  }
}
