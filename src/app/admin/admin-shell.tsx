"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { logoutAction } from "./actions";

const links = [
  { href: "/admin", label: "Pedidos", icon: "orders" },
  { href: "/admin/boletos", label: "Boletos", icon: "tickets" },
  { href: "/admin/cuentas", label: "Cuentas", icon: "accounts" },
  { href: "/admin/sorteo", label: "Sorteo", icon: "raffle" },
  { href: "/admin/sorteo/vivo", label: "En vivo", icon: "live" },
  { href: "/admin/verificar", label: "Verificar", icon: "verify" },
] as const;

function NavIcon({ name }: { name: (typeof links)[number]["icon"] }) {
  if (name === "live") {
    return (
      <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 10l4.55-2.28A1 1 0 0 1 21 8.62v6.76a1 1 0 0 1-1.45.89L15 14M5 18h8a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z" />
      </svg>
    );
  }
  if (name === "orders") {
    return (
      <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <path d="M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z" />
      </svg>
    );
  }
  if (name === "tickets") {
    return (
      <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 0 0-2 2v3a2 2 0 1 1 0 4v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3a2 2 0 1 1 0-4V7a2 2 0 0 0-2-2H5z" />
      </svg>
    );
  }
  if (name === "accounts") {
    return (
      <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3z" />
      </svg>
    );
  }
  if (name === "raffle") {
    return (
      <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 6V4m0 2a2 2 0 1 0 0 4m0-4a2 2 0 1 1 0 4m-6 8a2 2 0 1 0 0-4m0 4a2 2 0 1 1 0-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 1 0 0-4m0 4a2 2 0 1 1 0-4m0 4v2m0-6V4" />
      </svg>
    );
  }
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
    </svg>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/admin" || href === "/admin/sorteo") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  csrf,
  children,
}: {
  csrf: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const live = pathname === "/admin/sorteo/vivo";

  if (pathname === "/admin/login") {
    return children;
  }

  return (
    <div className={`admin-shell${live ? " is-live" : ""}`}>
      <header className="admin-topbar">
        <div className="admin-brand">
          <span className="brand-mark">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 0 0-2 2v3a2 2 0 1 1 0 4v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3a2 2 0 1 1 0-4V7a2 2 0 0 0-2-2H5z" />
            </svg>
          </span>
          <strong>Sorteos Admin</strong>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </header>

      {open ? (
        <button type="button" className="admin-backdrop" aria-label="Cerrar menú" onClick={() => setOpen(false)} />
      ) : null}

      <aside className={`admin-sidebar${open ? " is-open" : ""}`}>
        <div className="admin-brand">
          <span className="brand-mark">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 0 0-2 2v3a2 2 0 1 1 0 4v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3a2 2 0 1 1 0-4V7a2 2 0 0 0-2-2H5z" />
            </svg>
          </span>
          <div>
            <strong>Sorteos Admin</strong>
            <span>Panel de control</span>
          </div>
        </div>
        <nav>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <NavIcon name={link.icon} />
              {link.label}
            </Link>
          ))}
        </nav>
        <form action={logoutAction} className="admin-logout">
          <input type="hidden" name="csrf" value={csrf} />
          <button type="submit" className="logout-btn">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1" />
            </svg>
            Salir
          </button>
        </form>
      </aside>

      <div className="admin-main">{children}</div>
    </div>
  );
}
