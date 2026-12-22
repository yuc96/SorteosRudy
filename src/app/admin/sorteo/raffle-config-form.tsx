"use client";

import { useActionState, useRef, useState } from "react";
import { raffleAction } from "../actions";

type RaffleConfigFormProps = {
  csrf: string;
  name: string;
  price: number;
  totalTickets: number;
  winnerCount: number;
  salesStartAt: string;
  salesEndAt: string;
  drawAt: string;
  locked: boolean;
  submitLabel: string;
  saved: boolean;
};

function csrfFromCookie(fallback: string) {
  const match = document.cookie.match(/(?:^|; )sr_csrf=([^;]*)/);
  return match?.[1] ? decodeURIComponent(match[1]) : fallback;
}

export function RaffleConfigForm({
  csrf,
  name,
  price,
  totalTickets,
  winnerCount,
  salesStartAt,
  salesEndAt,
  drawAt,
  locked,
  submitLabel,
  saved,
}: RaffleConfigFormProps) {
  const [state, action, pending] = useActionState(raffleAction, null);
  const csrfRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name,
    price: String(price),
    total: String(totalTickets),
    winners: String(winnerCount),
    salesStartAt,
    salesEndAt,
    drawAt,
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function syncCsrf() {
    if (csrfRef.current) {
      csrfRef.current.value = csrfFromCookie(csrf);
    }
  }

  return (
    <form action={action} className="stack-form" onSubmit={syncCsrf}>
      <input ref={csrfRef} type="hidden" name="csrf" defaultValue={csrf} />
      {locked ? (
        <>
          <input type="hidden" name="price" value={form.price} />
          <input type="hidden" name="total" value={form.total} />
          <input type="hidden" name="winners" value={form.winners} />
        </>
      ) : null}
      <label>
        Nombre
        <input
          name="name"
          value={form.name}
          onChange={(event) => update("name", event.target.value)}
          required
        />
      </label>
      <div className="form-grid cols-3">
        <label>
          Precio del boleto
          <input
            name={locked ? undefined : "price"}
            type="number"
            min="0.01"
            step="0.01"
            value={form.price}
            onChange={(event) => update("price", event.target.value)}
            required
            disabled={locked}
          />
        </label>
        <label>
          Total de boletos
          <input
            name={locked ? undefined : "total"}
            type="number"
            min="1"
            value={form.total}
            onChange={(event) => update("total", event.target.value)}
            required
            disabled={locked}
          />
        </label>
        <label>
          Ganadores
          <input
            name={locked ? undefined : "winners"}
            type="number"
            min="1"
            value={form.winners}
            onChange={(event) => update("winners", event.target.value)}
            required
            disabled={locked}
          />
        </label>
      </div>
      <div className="form-grid cols-3">
        <label>
          Inicio de venta
          <input
            name="salesStartAt"
            type="datetime-local"
            value={form.salesStartAt}
            onChange={(event) => update("salesStartAt", event.target.value)}
            required
          />
        </label>
        <label>
          Fin de venta
          <input
            name="salesEndAt"
            type="datetime-local"
            value={form.salesEndAt}
            onChange={(event) => update("salesEndAt", event.target.value)}
            required
          />
        </label>
        <label>
          Día y hora del sorteo
          <input
            name="drawAt"
            type="datetime-local"
            value={form.drawAt}
            onChange={(event) => update("drawAt", event.target.value)}
            required
          />
        </label>
      </div>
      <p className="muted">Las fechas usan la hora de Ecuador. Puedes adelantar el día del sorteo.</p>
      {locked ? <p className="muted">Hay boletos vendidos: precio, total y ganadores quedan fijos.</p> : null}
      {state?.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {saved && !state?.error ? (
        <p className="form-ok" role="status">
          Sorteo guardado.
        </p>
      ) : null}
      <button type="submit" disabled={pending}>
        {pending ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}
