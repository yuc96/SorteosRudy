import { Suspense } from "react";
import { getRaffleDashboard } from "@/composition/commerce";
import { accountAction } from "../actions";
import { accountTypeLabel } from "../labels";
import { csrfValue, requireAdminId } from "../session";

async function AccountsBody() {
  await requireAdminId();
  const [{ accounts }, csrf] = await Promise.all([getRaffleDashboard(), csrfValue()]);

  return (
    <main className="work-page">
      <div className="page-head">
        <h1>Cuentas</h1>
      </div>
      {accounts.length === 0 ? <p className="muted">Todavía no hay cuentas para transferir.</p> : null}
      <ul className="account-list">
        {accounts.map((account) => (
          <li key={account.id}>
            <div>
              <strong>{account.bankName}</strong>
              <p>
                {accountTypeLabel(account.accountType)} · {account.accountNumber}
              </p>
              <p>
                {account.holderName} · {account.holderCedula} · {account.active ? "Activa" : "Inactiva"}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <section className="panel">
        <h2>Nueva cuenta</h2>
        <form action={accountAction} className="stack-form">
          <input type="hidden" name="csrf" value={csrf} />
          <label>
            Banco o cooperativa
            <input name="bankName" required />
          </label>
          <label>
            Tipo
            <select name="accountType" defaultValue="ahorros">
              <option value="ahorros">Ahorros</option>
              <option value="corriente">Corriente</option>
            </select>
          </label>
          <label>
            Titular
            <input name="holderName" required />
          </label>
          <label>
            Cédula del titular
            <input name="holderCedula" required inputMode="numeric" />
          </label>
          <label>
            Número de cuenta
            <input name="accountNumber" required />
          </label>
          <label className="check">
            <input name="active" type="checkbox" defaultChecked />
            Activa
          </label>
          <button type="submit">Guardar cuenta</button>
        </form>
      </section>
    </main>
  );
}

export default function AccountsPage() {
  return (
    <Suspense
      fallback={
        <main className="work-page">
          <h1>Cuentas</h1>
        </main>
      }
    >
      <AccountsBody />
    </Suspense>
  );
}
