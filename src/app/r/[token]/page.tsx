import { Suspense } from "react";
import { getRegistrationContext } from "@/composition/commerce";
import { connection } from "next/server";
import { publicRaffleTitle } from "@/shared/domain/public-raffle-title";
import { BrandHeader } from "@/app/brand-header";
import { CheckoutForm } from "./checkout-form";

function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("593") && digits.length === 12) {
    return `+593 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return digits ? `+${digits}` : phone;
}

async function RegisterBody({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  await connection();
  const { token } = await params;
  const query = await searchParams;
  const context = await getRegistrationContext(token);

  if (!context) {
    return (
      <main className="checkout-page">
        <section className="checkout-card">
          <BrandHeader />
          <h1>Este enlace ya no sirve</h1>
          <p>Vuelve a WhatsApp y pide uno nuevo.</p>
        </section>
      </main>
    );
  }

  const free = context.raffle?.kind === "free";
  const selling = Boolean(context.raffle?.selling && context.raffle.remaining > 0);
  const title = context.raffle ? publicRaffleTitle(context.raffle.name) : undefined;

  return (
    <main className="checkout-page">
      <section className="checkout-card">
        <BrandHeader title={title} />
        <header className="checkout-head">
          <p className="checkout-phone">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L17 13l4 1.5V18a2 2 0 0 1-2 2A15 15 0 0 1 5 6a2 2 0 0 1 2-3z" />
            </svg>
            <span>
              Teléfono <strong>{formatPhone(context.phone)}</strong>
            </span>
          </p>
        </header>

        {query.ok ? (
          <div className="checkout-success">
            <h2>{free ? "Registro confirmado" : "Compra registrada"}</h2>
            <p>
              {free
                ? "Revisa WhatsApp. Ahí te enviamos tus boletos."
                : "Revisa WhatsApp. Ahí te enviamos las cuentas para transferir."}
            </p>
          </div>
        ) : context.alreadyRegistered ? (
          <div className="checkout-success">
            <h2>Ya estás participando</h2>
            <p>Esta cédula o este WhatsApp ya tiene boletos en este sorteo.</p>
          </div>
        ) : !selling ? (
          <p className="checkout-error" role="alert">
            {context.raffle
              ? free
                ? "El registro ya cerró."
                : "La venta ya cerró."
              : "Todavía no hay un sorteo abierto."}
          </p>
        ) : (
          <CheckoutForm
            token={token}
            firstName={context.customer?.firstName ?? ""}
            lastName={context.customer?.lastName ?? ""}
            cedula={context.customer?.cedula ?? ""}
            kind={free ? "free" : "paid"}
            priceCents={context.raffle!.ticketPriceCents}
            ticketsPerParticipant={context.raffle!.ticketsPerParticipant}
            remaining={context.raffle!.remaining}
            submitLabel={free ? "Registrarme" : context.customer ? "Comprar" : "Registrarme y comprar"}
            error={query.error}
          />
        )}
      </section>
      {selling && !query.ok && !context.alreadyRegistered ? (
        <p className="checkout-note">
          {free
            ? "Los boletos llegan por WhatsApp al registrarte."
            : "Los boletos llegan por WhatsApp cuando se aprueba el comprobante."}
        </p>
      ) : null}
    </main>
  );
}

export default function RegisterPage(props: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="checkout-page">
          <section className="checkout-card">
            <BrandHeader />
          </section>
        </main>
      }
    >
      <RegisterBody {...props} />
    </Suspense>
  );
}
