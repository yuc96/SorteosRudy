import { Suspense } from "react";
import { listAdminTickets, ticketQrDataUrl } from "@/composition/commerce";
import { ticketStatusLabel } from "../labels";
import { requireAdminId } from "../session";

async function TicketsBody() {
  await requireAdminId();
  const tickets = await listAdminTickets();
  const withQr = await Promise.all(
    tickets.map(async (ticket) => ({
      ...ticket,
      qr: await ticketQrDataUrl(ticket.publicId),
    })),
  );

  return (
    <main className="work-page">
      <div className="page-head">
        <h1>Boletos</h1>
      </div>
      {withQr.length === 0 ? <p className="muted">Aún no hay boletos emitidos.</p> : null}
      <ul className="ticket-list">
        {withQr.map((ticket) => (
          <li key={ticket.id}>
            <div>
              <strong>{ticket.number}</strong>
              <p>
                {ticket.customer
                  ? `${ticket.customer.firstName} ${ticket.customer.lastName}`
                  : "Sin comprador"}
              </p>
              <p>
                {ticket.customer?.phone} · {ticket.customer?.cedula} · {ticketStatusLabel(ticket.status)}
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ticket.qr} alt={`QR del boleto ${ticket.number}`} width={96} height={96} />
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function TicketsPage() {
  return (
    <Suspense
      fallback={
        <main className="work-page">
          <h1>Boletos</h1>
        </main>
      }
    >
      <TicketsBody />
    </Suspense>
  );
}
