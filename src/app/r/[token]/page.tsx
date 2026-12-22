import { Suspense } from "react";
import { getRegistrationContext } from "@/composition/commerce";
import { connection } from "next/server";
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
          <h1>Enlace inválido</h1>
          <p>Pide un enlace nuevo por WhatsApp.</p>
        </section>
      </main>
    );
  }

  const selling = Boolean(context.raffle?.selling && context.raffle.remaining > 0);

  return (
    <main className="checkout-page">
      <section className="checkout-card">
        <header className="checkout-head">
          <h1>{context.customer ? "Tus datos" : "Registro"}</h1>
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
            <h2>Compra registrada</h2>
            <p>Revisa WhatsApp. Ahí te enviamos las cuentas para transferir.</p>
          </div>
        ) : !selling ? (
          <p className="checkout-error" role="alert">
            {context.raffle ? "Este sorteo no está a la venta en este momento." : "Todavía no hay un sorteo abierto."}
          </p>
        ) : (
          <CheckoutForm
            token={token}
            firstName={context.customer?.firstName ?? ""}
            lastName={context.customer?.lastName ?? ""}
            cedula={context.customer?.cedula ?? ""}
            priceCents={context.raffle!.ticketPriceCents}
            remaining={context.raffle!.remaining}
            raffleName={context.raffle!.name}
            submitLabel={context.customer ? "Comprar" : "Registrarme y comprar"}
            error={query.error}
          />
        )}
      </section>
      {selling && !query.ok ? (
        <p className="checkout-note">Los boletos llegan por WhatsApp cuando se aprueba el comprobante.</p>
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
            <h1>Registro</h1>
          </section>
        </main>
      }
    >
      <RegisterBody {...props} />
    </Suspense>
  );
}
