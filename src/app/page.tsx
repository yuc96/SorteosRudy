import { Suspense } from "react";
import { connection } from "next/server";
import { getPublicHome } from "@/composition/commerce";
import { publicRaffleTitle } from "@/shared/domain/public-raffle-title";
import { BrandHeader } from "./brand-header";

export async function generateMetadata() {
  await connection();
  const home = await getPublicHome();
  return {
    title: home.hasRaffle ? publicRaffleTitle(home.name) : "SierraNet",
  };
}

async function HomeBody() {
  await connection();
  const home = await getPublicHome();
  return (
    <main className="public-page">
      <section className="public-card">
        <BrandHeader title={home.hasRaffle ? publicRaffleTitle(home.name) : undefined} />
        {home.selling ? (
          <p>
            <a className="btn public-register" href="/registro">
              {home.free ? "Registrarme" : "Comprar boletos"}
            </a>
          </p>
        ) : home.hasRaffle ? (
          <p className="muted">
            {home.free
              ? "Escribe al WhatsApp del sorteo para registrarte."
              : "Escribe al WhatsApp del sorteo para registrarte y comprar boletos."}
          </p>
        ) : null}
        <p>
          <a href="/admin/login">Administración</a>
        </p>
      </section>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="public-page">
          <section className="public-card">
            <BrandHeader />
          </section>
        </main>
      }
    >
      <HomeBody />
    </Suspense>
  );
}
