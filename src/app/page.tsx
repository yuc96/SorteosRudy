import { Suspense } from "react";
import { HealthPanel } from "./health-panel";

export default function HomePage() {
  return (
    <main className="health-page">
      <h1>Estado del sistema</h1>
      <Suspense fallback={<p className="health-pending">Comprobando MongoDB…</p>}>
        <HealthPanel />
      </Suspense>
    </main>
  );
}
