"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { formatMoney } from "@/shared/domain/money";
import { registerCheckout, type CheckoutState } from "./actions";
import { FailureDialog } from "./failure-dialog";
import { checkoutFailure } from "./failure-copy";

type CheckoutFormProps = {
  token?: string;
  phone?: string;
  collectPhone?: boolean;
  firstName: string;
  lastName: string;
  cedula: string;
  kind: "paid" | "free";
  priceCents: number;
  ticketsPerParticipant: number;
  remaining: number;
  raffleName: string;
  submitLabel: string;
  error?: string;
  action?: (prev: CheckoutState, formData: FormData) => Promise<CheckoutState>;
};

function fieldError(error: string | undefined, field: "name" | "cedula" | "phone" | "form") {
  if (!error) {
    return null;
  }
  const text = error.toLowerCase();
  if (field === "cedula") {
    return text.includes("cédula") || text.includes("cedula") ? error : null;
  }
  if (field === "phone") {
    return text.includes("celular") || text.includes("teléfono") || text.includes("telefono") ? error : null;
  }
  if (field === "name") {
    return text.includes("nombre") || text.includes("apellido") ? error : null;
  }
  return text.includes("cédula") ||
    text.includes("cedula") ||
    text.includes("nombre") ||
    text.includes("apellido") ||
    text.includes("celular") ||
    text.includes("teléfono") ||
    text.includes("telefono")
    ? null
    : error;
}

export function CheckoutForm({
  token,
  phone = "",
  collectPhone = false,
  firstName,
  lastName,
  cedula,
  kind,
  priceCents,
  ticketsPerParticipant,
  remaining,
  raffleName,
  submitLabel,
  error,
  action = registerCheckout,
}: CheckoutFormProps) {
  const free = kind === "free";
  const max = Math.max(1, remaining);
  const initial: CheckoutState = {
    error,
    firstName,
    lastName,
    cedula,
    phone,
    quantity: 1,
  };
  const [state, formAction, pending] = useActionState(action, initial);
  const [quantity, setQuantity] = useState(Math.min(max, Math.max(1, state.quantity || 1)));
  const [quantityDraft, setQuantityDraft] = useState(String(Math.min(max, Math.max(1, state.quantity || 1))));
  const [firstNameValue, setFirstNameValue] = useState(state.firstName);
  const [lastNameValue, setLastNameValue] = useState(state.lastName);
  const [cedulaValue, setCedulaValue] = useState(state.cedula);
  const [phoneValue, setPhoneValue] = useState(state.phone);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localCode, setLocalCode] = useState<string | undefined>();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const cedulaRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const shownError = localError ?? state.error;
  const shownCode = localCode ?? state.code;
  const failureKey = shownError ? `${shownCode ?? ""}:${shownError}` : null;
  const failure =
    failureKey && dismissedKey !== failureKey ? checkoutFailure(shownCode, shownError!, free) : null;
  const cedulaHint = fieldError(shownError ?? undefined, "cedula");
  const nameHint = fieldError(shownError ?? undefined, "name");
  const phoneHint = fieldError(shownError ?? undefined, "phone");
  const parsedDraft = Number(quantityDraft);
  const shownQuantity =
    Number.isInteger(parsedDraft) && parsedDraft >= 1 ? Math.min(max, parsedDraft) : quantity;
  const total = useMemo(() => formatMoney(shownQuantity * priceCents), [shownQuantity, priceCents]);
  const ticketWord = shownQuantity === 1 ? "boleto" : "boletos";
  const granted = ticketsPerParticipant === 1 ? "1 boleto" : `${ticketsPerParticipant} boletos`;

  function clampQuantity(value: number) {
    if (!Number.isFinite(value)) {
      return 1;
    }
    return Math.min(max, Math.max(1, Math.trunc(value)));
  }

  function applyQuantity(value: number) {
    const next = clampQuantity(value);
    setQuantity(next);
    setQuantityDraft(String(next));
  }

  function closeFailure() {
    const field = failure?.field;
    setDismissedKey(failureKey);
    if (field === "cedula") {
      cedulaRef.current?.focus();
    }
    if (field === "name") {
      nameRef.current?.focus();
    }
    if (field === "phone") {
      phoneRef.current?.focus();
    }
  }

  return (
    <>
      <form
        action={formAction}
        className="checkout-form"
        noValidate
        onSubmit={(event) => {
          const namesOk = firstNameValue.trim().length >= 2 && lastNameValue.trim().length >= 2;
          if (!namesOk) {
            event.preventDefault();
            setLocalError("Nombres y apellidos son obligatorios.");
            setLocalCode("INVALID_NAME");
            setDismissedKey(null);
            return;
          }
          if (collectPhone && phoneValue.replace(/\D/g, "").length < 9) {
            event.preventDefault();
            setLocalError("El celular debe ser un número ecuatoriano válido, por ejemplo 0991234567.");
            setLocalCode("INVALID_PHONE");
            setDismissedKey(null);
            return;
          }
          if (cedulaValue.length !== 10) {
            event.preventDefault();
            setLocalError("La cédula debe tener exactamente 10 dígitos.");
            setLocalCode("INVALID_CEDULA");
            setDismissedKey(null);
            return;
          }
          if (!free) {
            const next = clampQuantity(Number(quantityDraft) || 1);
            applyQuantity(next);
            const field = event.currentTarget.elements.namedItem("quantity");
            if (field instanceof HTMLInputElement) {
              field.value = String(next);
            }
          }
          setLocalError(null);
          setLocalCode(undefined);
        }}
      >
        {token ? <input type="hidden" name="token" value={token} /> : null}
        <input type="hidden" name="kind" value={kind} />
        {free ? <input type="hidden" name="quantity" value={ticketsPerParticipant} /> : null}

        {collectPhone ? (
          <>
            <label>
              Celular
              <input
                ref={phoneRef}
                name="phone"
                value={phoneValue}
                inputMode="tel"
                autoComplete="tel"
                required
                aria-invalid={Boolean(phoneHint)}
                aria-describedby={phoneHint ? "phone-error" : "phone-help"}
                onChange={(event) => {
                  setPhoneValue(event.target.value);
                  setLocalError(null);
                  setLocalCode(undefined);
                }}
              />
            </label>
            {phoneHint ? (
              <p id="phone-error" className="checkout-error" role="alert">
                {phoneHint}
              </p>
            ) : (
              <p id="phone-help" className="checkout-help">
                Ejemplo: 0991234567
              </p>
            )}
          </>
        ) : null}

        <div className="checkout-names">
          <label>
            Nombres
            <input
              ref={nameRef}
              name="firstName"
              value={firstNameValue}
              autoComplete="given-name"
              required
              aria-invalid={Boolean(nameHint)}
              onChange={(event) => {
                setFirstNameValue(event.target.value);
                setLocalError(null);
                setLocalCode(undefined);
              }}
            />
          </label>
          <label>
            Apellidos
            <input
              name="lastName"
              value={lastNameValue}
              autoComplete="family-name"
              required
              aria-invalid={Boolean(nameHint)}
              onChange={(event) => {
                setLastNameValue(event.target.value);
                setLocalError(null);
                setLocalCode(undefined);
              }}
            />
          </label>
        </div>
        {nameHint ? (
          <p className="checkout-error" role="alert">
            {nameHint}
          </p>
        ) : null}

        <label>
          Cédula
          <input
            ref={cedulaRef}
            name="cedula"
            value={cedulaValue}
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            required
            aria-invalid={Boolean(cedulaHint)}
            aria-describedby={cedulaHint ? "cedula-error" : "cedula-help"}
            onChange={(event) => {
              setCedulaValue(event.target.value.replace(/\D/g, "").slice(0, 10));
              setLocalError(null);
              setLocalCode(undefined);
            }}
          />
        </label>
        {cedulaHint ? (
          <p id="cedula-error" className="checkout-error" role="alert">
            {cedulaHint}
          </p>
        ) : (
          <p id="cedula-help" className="checkout-help">
            10 dígitos, sin espacios.
          </p>
        )}

        {free ? (
          <div className="checkout-grant">
            <p className="checkout-qty-name">{raffleName}</p>
            <p className="checkout-qty-price">Recibes {granted}</p>
          </div>
        ) : (
          <>
            <div className="checkout-qty">
              <div>
                <p className="checkout-qty-name">{raffleName}</p>
                <p className="checkout-qty-price">{formatMoney(priceCents)} por boleto</p>
              </div>
              <div className="checkout-stepper">
                <button
                  type="button"
                  className="checkout-step"
                  aria-label="Quitar un boleto"
                  disabled={shownQuantity <= 1 || pending}
                  onClick={() => applyQuantity(shownQuantity - 1)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12h14" />
                  </svg>
                </button>
                <input
                  className="checkout-qty-value"
                  name="quantity"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={max}
                  step={1}
                  value={quantityDraft}
                  aria-label="Cantidad de boletos"
                  disabled={pending}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, "");
                    setQuantityDraft(digits);
                    const parsed = Number(digits);
                    if (digits && Number.isInteger(parsed) && parsed >= 1) {
                      setQuantity(Math.min(max, parsed));
                    }
                  }}
                  onBlur={() => applyQuantity(Number(quantityDraft))}
                />
                <button
                  type="button"
                  className="checkout-step"
                  aria-label="Agregar un boleto"
                  disabled={shownQuantity >= max || pending}
                  onClick={() => applyQuantity(shownQuantity + 1)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </button>
              </div>
            </div>
            <p className="checkout-stock">
              Quedan {remaining} {remaining === 1 ? "boleto" : "boletos"}.
            </p>
            <div className="checkout-total">
              <span>
                Total a transferir
                <small>
                  {shownQuantity} {ticketWord}
                </small>
              </span>
              <strong>{total}</strong>
            </div>
          </>
        )}

        <button type="submit" className="checkout-submit" disabled={pending}>
          {pending ? (free ? "Registrando…" : "Comprando…") : submitLabel}
        </button>
      </form>
      <FailureDialog failure={failure} onClose={closeFailure} />
    </>
  );
}
