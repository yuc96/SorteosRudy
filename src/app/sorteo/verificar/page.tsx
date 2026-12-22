import { Suspense } from "react";
import { auditPublicDraw } from "@/composition/audit";
import { connection } from "next/server";

async function AuditBody() {
  await connection();
  const draw = await auditPublicDraw();

  if (!draw) {
    return (
      <main className="public-page">
        <section className="public-card">
          <h1>Sorteo</h1>
          <p className="muted">Todavía no hay un sorteo publicado.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="public-page">
      <section className="public-card">
        <h1>Auditoría del sorteo</h1>
        <p>{draw.raffleName}</p>
        <p className="audit-hash">Hash de boletos: {draw.entriesHash}</p>
        <p className="audit-hash">Compromiso: {draw.commitHash}</p>
        <p>Lista íntegra: {draw.entriesOk ? "coincide" : "no coincide"}</p>
        {draw.hashOk !== null ? (
          <p>Semilla: {draw.hashOk ? "coincide con el compromiso" : "no coincide"}</p>
        ) : null}
        <ol className="audit-list">
          {draw.winners.map((winner, index) => (
            <li key={winner.ticketId}>
              {winner.ticketNumber} {winner.customerName}
              {draw.recomputed[index] ? ` · recálculo ${draw.recomputed[index]}` : ""}
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

export default function PublicAuditPage() {
  return (
    <Suspense
      fallback={
        <main className="public-page">
          <section className="public-card">
            <h1>Auditoría del sorteo</h1>
          </section>
        </main>
      }
    >
      <AuditBody />
    </Suspense>
  );
}
