import { Suspense } from "react";
import { listAdminOrders } from "@/composition/commerce";
import { formatMoney } from "@/shared/domain/money";
import { resendTicketsAction, reviewAction } from "./actions";
import { orderStatusLabel } from "./labels";
import { ReceiptReview } from "./receipt-review";
import { csrfValue, requireAdminId } from "./session";

const reviewFirst = {
  receipt_received: 0,
  awaiting_receipt: 1,
  approved: 2,
  rejected: 3,
  cancelled: 4,
} as const;

async function OrdersBody({ aviso }: { aviso?: string }) {
  await requireAdminId();
  const [orders, csrf] = await Promise.all([listAdminOrders(), csrfValue()]);
  const sorted = [...orders].sort(
    (left, right) => (reviewFirst[left.status] ?? 9) - (reviewFirst[right.status] ?? 9),
  );

  return (
    <main className="work-page">
      <div className="page-head">
        <h1>Pedidos</h1>
      </div>
      {aviso ? (
        <p className={aviso === "Boletos reenviados." ? "form-ok" : "form-error"} role="status">
          {aviso}
        </p>
      ) : null}
      {sorted.length === 0 ? <p className="muted">Todavía no hay compras.</p> : null}
      <ul className="order-list">
        {sorted.map((order) => {
          const customerName = order.customer
            ? `${order.customer.firstName} ${order.customer.lastName}`
            : order.phone;
          const canReview = order.status === "receipt_received";
          const canResend = order.status === "approved";

          return (
            <li key={order.id}>
              <div>
                <strong>{customerName}</strong>
                <p>
                  {order.quantity} boletos · {order.amountCents === 0 ? "Gratis" : formatMoney(order.amountCents)} ·{" "}
                  {orderStatusLabel(order.status)}
                </p>
                <p>
                  {order.phone}
                  {order.customer ? ` · ${order.customer.cedula}` : ""}
                </p>
              </div>
              <div className="row-actions">
                {order.receipt ? (
                  <ReceiptReview
                    receiptId={order.receipt.id}
                    mimeType={order.receipt.mimeType}
                    orderId={order.id}
                    csrf={csrf}
                    customerName={customerName}
                    canReview={canReview}
                  />
                ) : null}
                {canReview ? (
                  <form action={reviewAction} className="row-actions">
                    <input type="hidden" name="csrf" value={csrf} />
                    <input type="hidden" name="orderId" value={order.id} />
                    <button name="decision" value="approve" type="submit">
                      Aprobar
                    </button>
                    <button name="decision" value="reject" type="submit" className="btn-danger">
                      Rechazar
                    </button>
                  </form>
                ) : null}
                {canResend ? (
                  <form action={resendTicketsAction}>
                    <input type="hidden" name="csrf" value={csrf} />
                    <input type="hidden" name="orderId" value={order.id} />
                    <button type="submit" className="btn-secondary">
                      Reenviar boletos
                    </button>
                  </form>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

async function OrdersLoader({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const query = await searchParams;
  return <OrdersBody aviso={query.aviso} />;
}

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="work-page">
          <h1>Pedidos</h1>
        </main>
      }
    >
      <OrdersLoader searchParams={searchParams} />
    </Suspense>
  );
}
