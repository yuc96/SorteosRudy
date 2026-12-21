import { connection } from "next/server";
import { makeCheckHealth } from "@/composition/health";
import { ConfigurationError } from "@/shared/domain/errors";

type HealthView =
  | {
      kind: "status";
      status: Awaited<ReturnType<ReturnType<typeof makeCheckHealth>["execute"]>>;
    }
  | { kind: "error"; message: string };

async function loadHealthView(): Promise<HealthView> {
  await connection();

  try {
    const status = await makeCheckHealth().execute();
    return { kind: "status", status };
  } catch (error) {
    const message =
      error instanceof ConfigurationError
        ? error.message
        : "No se pudo comprobar el sistema.";

    return { kind: "error", message };
  }
}

export async function HealthPanel() {
  const view = await loadHealthView();

  if (view.kind === "error") {
    return (
      <section className="health-panel" role="alert">
        <p className="health-state is-degraded">Sin comprobar</p>
        <p className="health-error">{view.message}</p>
      </section>
    );
  }

  const isOk = view.status.state === "ok";

  return (
    <section className="health-panel" aria-live="polite">
      <p className={`health-state ${isOk ? "is-ok" : "is-degraded"}`}>
        {isOk ? "Operativo" : "Degradado"}
      </p>
      <dl className="health-facts">
        <div>
          <dt>MongoDB</dt>
          <dd>{view.status.mongo === "up" ? "Disponible" : "No disponible"}</dd>
        </div>
        <div>
          <dt>Comprobado</dt>
          <dd>
            <time dateTime={view.status.checkedAt.toISOString()}>
              {view.status.checkedAt.toLocaleString("es")}
            </time>
          </dd>
        </div>
      </dl>
      <p className="health-api">
        <a href="/api/health">JSON en /api/health</a>
      </p>
    </section>
  );
}
