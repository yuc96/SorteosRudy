"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { loginAction } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(loginAction, null);
  const [visible, setVisible] = useState(false);

  return (
    <main className="auth-page">
      <section className="auth-card">
        <header className="brand-header">
          <a className="brand-logo-link" href="https://sierranet.ec">
            <Image
              className="brand-logo"
              src="/sierranet-logo-white.png"
              alt="SierraNet"
              width={220}
              height={62}
              priority
            />
          </a>
          <p className="brand-domain">
            <a href="https://sierranet.ec">sierranet.ec</a>
          </p>
        </header>
        <h1>Iniciar sesión</h1>
        <form action={action} className="stack-form">
          <label>
            Usuario
            <input name="username" autoComplete="username" required />
          </label>
          <label>
            Contraseña
            <span className="password-field">
              <input
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                onClick={() => setVisible((value) => !value)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
                  <path d="M2.5 12C3.7 7.9 7.5 5 12 5s8.3 2.9 9.5 7c-1.2 4.1-5 7-9.5 7s-8.3-2.9-9.5-7z" />
                </svg>
              </button>
            </span>
          </label>
          {state?.error ? (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          ) : null}
          <button type="submit" disabled={pending}>
            {pending ? "Entrando…" : "Entrar al panel"}
          </button>
        </form>
      </section>
    </main>
  );
}
