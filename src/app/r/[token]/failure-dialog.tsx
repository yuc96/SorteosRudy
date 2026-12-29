"use client";

import { useEffect, useId, useRef } from "react";
import type { CheckoutFailure } from "./failure-copy";

type FailureDialogProps = {
  failure: CheckoutFailure | null;
  onClose: () => void;
};

export function FailureDialog({ failure, onClose }: FailureDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const detailId = useId();
  const actionRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (failure && !dialog.open) {
      dialog.showModal();
      actionRef.current?.focus();
    }
    if (!failure && dialog.open) {
      dialog.close();
    }
  }, [failure]);

  return (
    <dialog
      ref={dialogRef}
      className="failure-dialog"
      aria-labelledby={titleId}
      aria-describedby={detailId}
      onClose={onClose}
    >
      {failure ? (
        <>
          <div className="failure-dialog-body">
            <h2 id={titleId}>{failure.title}</h2>
            <p id={detailId}>{failure.detail}</p>
          </div>
          <div className="failure-dialog-actions">
            <button ref={actionRef} type="button" onClick={onClose}>
              {failure.action}
            </button>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
