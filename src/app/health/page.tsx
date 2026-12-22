import { Suspense } from "react";
import { HealthPanel } from "../health-panel";

export default function HealthPage() {
  return (
    <main className="public-page">
      <section className="public-card">
        <h1>Estado del sistema</h1>
        <Suspense fallback={<p className="health-pending">Comprobando MongoDB…</p>}>
          <HealthPanel />
        </Suspense>
      </section>
    </main>
  );
}
