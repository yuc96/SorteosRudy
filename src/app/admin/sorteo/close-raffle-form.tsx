"use client";

import { useActionState } from "react";
import { closeRaffleAction } from "../actions";

export function CloseRaffleForm({ csrf }: { csrf: string }) {
  const [state, action, pending] = useActionState(closeRaffleAction, null);

  return (
    <form action={action} className="close-raffle-form">
      <input type="hidden" name="csrf" value={csrf} />
      {state?.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="btn btn-secondary" disabled={pending}>
        {pending ? "Cerrando…" : "Cerrar sorteo"}
      </button>
    </form>
  );
}
