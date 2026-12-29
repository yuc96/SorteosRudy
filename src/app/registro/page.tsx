import { Suspense } from "react";
import { connection } from "next/server";
import { getPublicRegistration } from "@/composition/commerce";
import { CheckoutForm } from "@/app/r/[token]/checkout-form";
import { registerPublicCheckout } from "./actions";

async function PublicRegisterBody({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const raffle = await getPublicRegistration();
  const title = raffle.selling ? raffle.name : "Registro";

  return (
    <main className="checkout-page">
      <section className="checkout-card">
        <header className="checkout-head">
          <h1>{title}</h1>
        </header>

        {query.ok ? (
          <div className="checkout-success">
            <h2>{raffle.free ? "Registro confirmado" : "Compra registrada"}</h2>
            <p>
              {raffle.free
                ? "Revisa WhatsApp. Ahí te enviamos tus boletos."
                : "Revisa WhatsApp. Ahí te enviamos las cuentas para transferir."}
            </p>
          </div>
        ) : !raffle.selling ? (
          <p className="checkout-error" role="alert">
            {!raffle.hasRaffle
              ? "Todavía no hay un sorteo abierto."
              : raffle.free
                ? "El registro ya cerró."
                : "La venta ya cerró."}
          </p>
        ) : (
          <CheckoutForm
            collectPhone
            firstName=""
            lastName=""
            cedula=""
            kind={raffle.free ? "free" : "paid"}
            priceCents={raffle.ticketPriceCents}
            ticketsPerParticipant={raffle.ticketsPerParticipant}
            remaining={raffle.remaining}
            raffleName={raffle.name}
            submitLabel={raffle.free ? "Registrarme" : "Registrarme y comprar"}
            error={query.error}
            action={registerPublicCheckout}
          />
        )}
      </section>
      {raffle.selling && !query.ok ? (
        <p className="checkout-note">
          {raffle.free
            ? "Los boletos llegan por WhatsApp al registrarte."
            : "Los boletos llegan por WhatsApp cuando se aprueba el comprobante."}
        </p>
      ) : null}
    </main>
  );
}

export default function PublicRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="checkout-page">
          <section className="checkout-card">
            <h1>Registro</h1>
          </section>
        </main>
      }
    >
      <PublicRegisterBody searchParams={searchParams} />
    </Suspense>
  );
}
