import { Suspense } from "react";
import { TicketScanner } from "./scanner";
import { requireAdminId } from "../session";

async function VerifyBody() {
  await requireAdminId();

  return (
    <main className="work-page">
      <div className="page-head">
        <h1>Verificar ganador</h1>
      </div>
      <div className="scanner-box">
        <TicketScanner />
      </div>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <main className="work-page">
          <h1>Verificar ganador</h1>
        </main>
      }
    >
      <VerifyBody />
    </Suspense>
  );
}
