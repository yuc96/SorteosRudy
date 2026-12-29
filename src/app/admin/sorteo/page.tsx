import { Suspense } from "react";
import Link from "next/link";
import { getRaffleDashboard, listAdminTickets, publicRegistrationUrl } from "@/composition/commerce";
import {
  defaultRaffleSchedule,
  formatEcuadorDateTime,
  formatEcuadorDateTimeLocal,
} from "@/shared/domain/ecuador-time";
import { formatMoney } from "@/shared/domain/money";
import { commitDrawAction } from "../actions";
import { raffleStatusLabel, ticketStatusLabel } from "../labels";
import { csrfValue, requireAdminId } from "../session";
import { CloseRaffleForm } from "./close-raffle-form";
import { CopyHash } from "./copy-hash";
import { CopyUrl } from "./copy-url";
import { RaffleConfigForm } from "./raffle-config-form";

async function RaffleBody({ saved }: { saved: boolean }) {
  await requireAdminId();
  const [{ raffle, draw, history }, tickets, csrf] = await Promise.all([
    getRaffleDashboard(),
    listAdminTickets(),
    csrfValue(),
  ]);
  const sold = raffle?.soldCount ?? 0;
  const total = raffle?.totalTickets ?? 0;
  const percent = total > 0 ? Math.min(100, Math.round((sold / total) * 100)) : 0;
  const ticketsByNumber = new Map(tickets.map((ticket) => [ticket.number, ticket]));
  const entries = draw?.entries ?? tickets.map((ticket) => ticket.number).sort();
  const latest = draw?.winners.at(-1);
  const drawComplete = Boolean(raffle && draw && draw.winners.length >= raffle.winnerCount);
  const configLocked = Boolean(raffle && raffle.status !== "draft" && raffle.soldCount > 0);
  const schedule = raffle
    ? {
        salesStartAt: raffle.salesStartAt,
        salesEndAt: raffle.salesEndAt,
        drawAt: raffle.drawAt,
      }
    : defaultRaffleSchedule(new Date());

  return (
    <main className="work-page">
      <div className="page-head">
        <div>
          <h1>
            {raffle?.name ?? "Nuevo sorteo"}
            {raffle ? (
              <span className={`status-pill${raffle.status === "selling" ? "" : " is-idle"}`}>
                {raffleStatusLabel(raffle.status)}
              </span>
            ) : null}
          </h1>
        </div>
        {raffle ? (
          <Link href="/admin/sorteo/vivo" className="btn btn-secondary stream-btn">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 10l4.55-2.28A1 1 0 0 1 21 8.62v6.76a1 1 0 0 1-1.45.89L15 14M5 18h8a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z" />
            </svg>
            Abrir transmisión
          </Link>
        ) : null}
      </div>

      {raffle ? (
        <div className="hash-box">
          <div>
            <p>URL pública</p>
            <code>{publicRegistrationUrl()}</code>
          </div>
          <CopyUrl value={publicRegistrationUrl()} />
        </div>
      ) : null}

      {raffle ? (
        <div className="kpi-row">
          <article className="panel kpi">
            <p>{raffle.kind === "free" ? "Tipo" : "Precio del boleto"}</p>
            <strong>{raffle.kind === "free" ? "Gratis" : formatMoney(raffle.ticketPriceCents)}</strong>
          </article>
          <article className="panel kpi">
            <p>{raffle.kind === "free" ? "Emitidos" : "Vendidos"}</p>
            <strong>
              {sold} / {total}
            </strong>
            <div className="kpi-meter" aria-hidden="true">
              <span style={{ width: `${percent}%` }} />
            </div>
          </article>
          <article className="panel kpi">
            <p>Ganadores</p>
            <strong>{raffle.winnerCount}</strong>
          </article>
        </div>
      ) : null}

      <section className="panel">
        <h2>{raffle ? "Configuración del sorteo" : "Nuevo sorteo"}</h2>
        <RaffleConfigForm
          csrf={csrf}
          name={raffle?.name ?? "Sorteo Rudy"}
          kind={raffle?.kind === "free" ? "free" : "paid"}
          price={raffle ? raffle.ticketPriceCents / 100 : 1}
          ticketsPerParticipant={raffle?.ticketsPerParticipant ?? 1}
          totalTickets={raffle?.totalTickets ?? 100}
          winnerCount={raffle?.winnerCount ?? 1}
          salesStartAt={formatEcuadorDateTimeLocal(schedule.salesStartAt)}
          salesEndAt={formatEcuadorDateTimeLocal(schedule.salesEndAt)}
          drawAt={formatEcuadorDateTimeLocal(schedule.drawAt)}
          locked={configLocked}
          submitLabel={raffle ? "Guardar sorteo" : "Crear sorteo"}
          saved={saved}
        />
      </section>

      {raffle && !draw ? (
        <form action={commitDrawAction}>
          <input type="hidden" name="csrf" value={csrf} />
          <button type="submit">
            {raffle.kind === "free" ? "Cerrar registro y publicar hash" : "Cerrar ventas y publicar hash"}
          </button>
        </form>
      ) : null}

      {draw ? (
        <div className="hash-box">
          <div>
            <p>Compromiso publicado</p>
            <code>{draw.commitHash}</code>
          </div>
          <CopyHash value={draw.commitHash} />
        </div>
      ) : null}

      {raffle ? (
        <section className="panel">
          <h2>Boletos para el vivo</h2>
          <div className="panel-body">
            {entries.length === 0 ? (
              <p className="muted">
                {raffle.kind === "free"
                  ? "Cuando alguien se registre, aquí aparecen los boletos que entran al sorteo."
                  : "Cuando se aprueben transferencias, aquí aparecen los boletos que entran al sorteo."}
              </p>
            ) : (
              <ul className="draw-entries">
                {entries.map((number) => {
                  const ticket = ticketsByNumber.get(number);
                  const winner = draw?.winners.find((item) => item.ticketNumber === number);
                  return (
                    <li key={number}>
                      <strong>{number}</strong>
                      <span>
                        {ticket?.customer
                          ? `${ticket.customer.firstName} ${ticket.customer.lastName}`
                          : winner?.customerName ?? "Sin comprador"}
                      </span>
                      <span>{ticket ? ticketStatusLabel(ticket.status) : "Emitido"}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      {raffle ? (
        <section className="panel">
          <h2>Sorteo en vivo</h2>
          <div className="panel-body live-admin">
            <p className="live-admin-number">{latest?.ticketNumber ?? "----"}</p>
            <p className="live-admin-name">{latest?.customerName ?? "Todavía no hay ganador"}</p>
            {draw?.winners.length ? (
              <ol className="live-admin-history">
                {draw.winners.map((winner) => (
                  <li key={winner.ticketId}>
                    {winner.position}. {winner.ticketNumber} {winner.customerName}
                  </li>
                ))}
              </ol>
            ) : null}
            {!draw ? (
              <p className="muted">
                {raffle.kind === "free"
                  ? "Cierra el registro y publica el hash para poder sortear."
                  : "Cierra las ventas y publica el hash para poder sortear."}
              </p>
            ) : null}
            {drawComplete ? <p className="muted">Ya se sortearon todos los ganadores.</p> : null}
            <div className="live-admin-actions">
              <Link href="/admin/sorteo/vivo" className="btn">
                Empezar sorteo
              </Link>
              {drawComplete ? <CloseRaffleForm csrf={csrf} /> : null}
            </div>
          </div>
        </section>
      ) : null}

      <section className="panel">
        <h2>Sorteos cerrados</h2>
        <div className="panel-body">
          {history.length === 0 ? (
            <p className="muted">Cuando cierres un sorteo, aquí quedan el nombre, las fechas y los ganadores.</p>
          ) : (
            <ol className="raffle-history">
              {history.map((item) => (
                <li key={item.raffle.id}>
                  <h3>{item.raffle.name}</h3>
                  <p>
                    {item.raffle.kind === "free" ? "Registro" : "Venta"}{" "}
                    {formatEcuadorDateTime(item.raffle.salesStartAt)} — {formatEcuadorDateTime(item.raffle.salesEndAt)}
                  </p>
                  <p>Sorteo {formatEcuadorDateTime(item.raffle.drawAt)}</p>
                  {item.winners.length === 0 ? (
                    <p className="muted">Sin ganadores registrados.</p>
                  ) : (
                    <ol>
                      {item.winners.map((winner) => (
                        <li key={winner.ticketId}>
                          #{winner.position} · boleto {winner.ticketNumber} · {winner.customerName}
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </main>
  );
}

async function RaffleLoader({
  searchParams,
}: {
  searchParams: Promise<{ guardado?: string }>;
}) {
  const query = await searchParams;
  return <RaffleBody saved={query.guardado === "1"} />;
}

export default function RafflePage({
  searchParams,
}: {
  searchParams: Promise<{ guardado?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="work-page">
          <h1>Sorteo</h1>
        </main>
      }
    >
      <RaffleLoader searchParams={searchParams} />
    </Suspense>
  );
}
