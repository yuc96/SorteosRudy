import { Suspense } from "react";
import { connection } from "next/server";
import { getPublicRegistration } from "@/composition/commerce";
import { publicRaffleTitle } from "@/shared/domain/public-raffle-title";
import { CheckoutForm } from "@/app/r/[token]/checkout-form";
import { BrandHeader } from "@/app/brand-header";
import { registerPublicCheckout } from "./actions";

export async function generateMetadata() {
  await connection();
  const raffle = await getPublicRegistration();
  return {
    title: raffle.hasRaffle ? publicRaffleTitle(raffle.name) : "SierraNet",
  };
}

async function PublicRegisterBody({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const raffle = await getPublicRegistration();
  const title = raffle.hasRaffle ? publicRaffleTitle(raffle.name) : undefined;

  return (
    <main className="checkout-page">
      <section className="checkout-card">
        <BrandHeader title={title} />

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
            <BrandHeader />
          </section>
        </main>
      }
    >
      <PublicRegisterBody searchParams={searchParams} />
    </Suspense>
  );
}
