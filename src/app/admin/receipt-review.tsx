"use client";

import { useEffect, useId, useRef, useState } from "react";
import { reviewAction } from "./actions";

type ReceiptReviewProps = {
  receiptId: string;
  mimeType: string;
  orderId: string;
  csrf: string;
  customerName: string;
  canReview: boolean;
};

export function ReceiptReview({
  receiptId,
  mimeType,
  orderId,
  csrf,
  customerName,
  canReview,
}: ReceiptReviewProps) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const src = `/api/admin/receipts/${receiptId}`;
  const isPdf = mimeType === "application/pdf";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="btn-secondary"
        onClick={() => {
          setBroken(false);
          setOpen(true);
        }}
      >
        Ver comprobante
      </button>
      <dialog
        ref={dialogRef}
        className="receipt-dialog"
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
      >
        <div className="receipt-dialog-head">
          <h2 id={titleId}>Comprobante de {customerName}</h2>
          <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
            Cerrar
          </button>
        </div>
        <div className="receipt-dialog-body">
          {broken ? (
            <p className="muted">No se pudo mostrar el comprobante. Vuelve a abrirlo o pide que lo reenvíen.</p>
          ) : isPdf ? (
            <iframe title={`Comprobante de ${customerName}`} src={src} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={`Comprobante de ${customerName}`} onError={() => setBroken(true)} />
          )}
        </div>
        {canReview ? (
          <form action={reviewAction} className="receipt-dialog-actions">
            <input type="hidden" name="csrf" value={csrf} />
            <input type="hidden" name="orderId" value={orderId} />
            <button name="decision" value="approve" type="submit">
              Aprobar
            </button>
            <button name="decision" value="reject" type="submit" className="btn-danger">
              Rechazar
            </button>
          </form>
        ) : null}
      </dialog>
    </>
  );
}
