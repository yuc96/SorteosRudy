"use client";

import { useEffect, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

export function TicketScanner() {
  const [result, setResult] = useState("Apunta la cámara al QR.");

  useEffect(() => {
    const scanner = new Html5Qrcode("qr-reader");
    let active = true;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 8, qrbox: 240 },
        async (decoded) => {
          const id = decoded.split("t=").at(-1)?.split("&")[0] ?? decoded;
          const response = await fetch(`/verificar?t=${encodeURIComponent(id)}`, {
            headers: { Accept: "application/json" },
          });
          const data = (await response.json()) as { valid: boolean; winner: boolean; number?: string };
          if (!active) {
            return;
          }
          setResult(
            data.valid
              ? data.winner
                ? `Boleto ${data.number} es ganador.`
                : `Boleto ${data.number} es válido, no ganó.`
              : "Este QR no corresponde a un boleto.",
          );
        },
        () => undefined,
      )
      .catch(() => {
        if (active) {
          setResult("No se pudo abrir la cámara.");
        }
      });

    return () => {
      active = false;
      try {
        const stopping = scanner.stop();
        void stopping.catch(() => undefined);
      } catch {
        // The camera never started, so there is nothing to stop.
      }
    };
  }, []);

  return (
    <div>
      <div id="qr-reader" />
      <p className="muted">{result}</p>
    </div>
  );
}
