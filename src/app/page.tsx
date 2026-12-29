import { Suspense } from "react";
import { connection } from "next/server";
import { getPublicHome } from "@/composition/commerce";

async function HomeBody() {
  await connection();
  const home = await getPublicHome();
  return (
    <main className="public-page">
      <section className="public-card">
        <h1>{home.name}</h1>
        {home.selling ? (
          <p>
            <a className="btn public-register" href="/registro">
              {home.free ? "Registrarme" : "Comprar boletos"}
            </a>
          </p>
        ) : (
          <p className="muted">
            {home.free
              ? "Escribe al WhatsApp del sorteo para registrarte."
              : "Escribe al WhatsApp del sorteo para registrarte y comprar boletos."}
          </p>
        )}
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
            <h1>Sorteos Rudy</h1>
          </section>
        </main>
      }
    >
      <HomeBody />
    </Suspense>
  );
}
