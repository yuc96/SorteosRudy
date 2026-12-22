import { Suspense } from "react";
import { getLiveDrawStage } from "@/composition/commerce";
import { csrfValue, requireAdminId } from "../../session";
import { LiveStage } from "./live-stage";

async function LiveBody() {
  await requireAdminId();
  const [stage, csrf] = await Promise.all([getLiveDrawStage(), csrfValue()]);

  return <LiveStage csrf={csrf} {...stage} />;
}

export default function LiveDrawPage() {
  return (
    <Suspense
      fallback={
        <main className="live-stage">
          <h1>Sorteo</h1>
        </main>
      }
    >
      <LiveBody />
    </Suspense>
  );
}
