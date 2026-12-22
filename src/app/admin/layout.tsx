import { Suspense } from "react";
import { AdminShell } from "./admin-shell";
import { csrfValue, currentAdminId } from "./session";

async function AdminChrome({ children }: { children: React.ReactNode }) {
  const adminId = await currentAdminId();
  if (!adminId) {
    return children;
  }

  const csrf = await csrfValue();
  return <AdminShell csrf={csrf}>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="work-page">
          <h1>Sorteos Admin</h1>
        </main>
      }
    >
      <AdminChrome>{children}</AdminChrome>
    </Suspense>
  );
}
