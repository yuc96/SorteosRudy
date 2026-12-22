"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { closeLiveAction, drawLiveAction, redrawLiveAction } from "../../actions";

type LiveParticipant = {
  ticket: string;
  name: string;
};

type LiveWinner = {
  position: number;
  ticketId: string;
  ticketNumber: string;
  customerName: string;
};

type LiveStageProps = {
  csrf: string;
  raffleName: string;
  winnerCount: number;
  clientSeed: string | null;
  winners: LiveWinner[];
  participants: LiveParticipant[];
  drawReady: boolean;
  drawComplete: boolean;
  canClose: boolean;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
};

function remainingParticipants(participants: LiveParticipant[], winners: LiveWinner[]) {
  const taken = new Set(winners.map((winner) => winner.ticketNumber));
  return participants.filter((participant) => !taken.has(participant.ticket));
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function spawnConfetti(canvas: HTMLCanvasElement, particles: Particle[]) {
  const colors = ["#10b981", "#f59e0b", "#38bdf8", "#f43f5e", "#ffffff"];
  for (let i = 0; i < 110; i += 1) {
    particles.push({
      x: canvas.width / 2 + (Math.random() - 0.5) * 180,
      y: canvas.height * 0.38,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 14 - 4,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)] ?? "#10b981",
      rotation: Math.random() * 360,
      vr: (Math.random() - 0.5) * 12,
    });
  }
}

export function LiveStage({
  csrf,
  raffleName,
  winnerCount,
  clientSeed,
  winners: initialWinners,
  participants,
  drawReady,
  drawComplete: initialComplete,
  canClose: initialCanClose,
}: LiveStageProps) {
  const router = useRouter();
  const [winners, setWinners] = useState(initialWinners);
  const [seed, setSeed] = useState(clientSeed ?? "");
  const [rolling, setRolling] = useState(false);
  const [complete, setComplete] = useState(initialComplete);
  const [canClose, setCanClose] = useState(initialCanClose);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(
    initialComplete ? "Sorteo finalizado" : "Listo para sortear",
  );
  const latest = winners.at(-1);
  const [displayName, setDisplayName] = useState(
    initialComplete ? (latest?.customerName ?? "Sorteo finalizado") : "¿Quién será el ganador?",
  );
  const [displayTicket, setDisplayTicket] = useState(
    initialComplete && latest
      ? `Boleto #${latest.ticketNumber}`
      : `${remainingParticipants(participants, initialWinners).length} boletos participantes`,
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const frameRef = useRef<number | null>(null);
  const nextPosition = winners.length + 1;
  const canStart = drawReady && !complete && !rolling;
  const buttonLabel = !drawReady
    ? "Empezar sorteo"
    : complete
      ? "Sorteo finalizado"
      : winners.length === 0
        ? "Empezar sorteo"
        : `Sortear Ganador #${nextPosition}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  function launchConfetti() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }
    spawnConfetti(canvas, particlesRef.current);
    if (frameRef.current == null) {
      const tick = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particlesRef.current = particlesRef.current.filter((particle) => {
          particle.vy += 0.35;
          particle.x += particle.vx;
          particle.y += particle.vy;
          particle.rotation += particle.vr;
          ctx.save();
          ctx.translate(particle.x, particle.y);
          ctx.rotate((particle.rotation * Math.PI) / 180);
          ctx.fillStyle = particle.color;
          ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.6);
          ctx.restore();
          return particle.y <= canvas.height + 20;
        });
        if (particlesRef.current.length > 0) {
          frameRef.current = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          frameRef.current = null;
        }
      };
      frameRef.current = requestAnimationFrame(tick);
    }
  }

  function resetCenter(nextWinners: LiveWinner[]) {
    const left = remainingParticipants(participants, nextWinners).length;
    setDisplayName("¿Quién será el ganador?");
    setDisplayTicket(`${left} boletos participantes`);
    setStatus("Listo para sortear");
  }

  async function revealWinner(winner: LiveWinner, nextWinners: LiveWinner[], poolFrom: LiveWinner[]) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pool = remainingParticipants(participants, poolFrom);
    if (!reduce && pool.length > 0) {
      let delay = 45;
      let elapsed = 0;
      await new Promise<void>((resolve) => {
        const step = () => {
          const item = pool[Math.floor(Math.random() * pool.length)] ?? winner;
          setDisplayName(item.name);
          setDisplayTicket(`Boleto #${item.ticket}`);
          elapsed += delay;
          if (elapsed < 3400) {
            delay = Math.min(340, delay * 1.12);
            window.setTimeout(step, delay);
          } else {
            resolve();
          }
        };
        step();
      });
    }
    setWinners(nextWinners);
    setDisplayName(winner.customerName);
    setDisplayTicket(`Boleto #${winner.ticketNumber} · Ganador #${winner.position}`);
    setStatus(`Tenemos ganador #${winner.position}`);
    if (!reduce) {
      launchConfetti();
    }
    if (nextWinners.length >= winnerCount) {
      setComplete(true);
      setCanClose(true);
      setStatus("Sorteo finalizado");
      return;
    }
    setComplete(false);
    setCanClose(false);
    if (!reduce) {
      await wait(2200);
    }
    resetCenter(nextWinners);
  }

  async function startDraw() {
    if (!canStart) {
      return;
    }
    const client = seed.trim();
    if (!client) {
      setError("Ingresa la semilla pública del vivo.");
      return;
    }
    setError(null);
    setRolling(true);
    setStatus(`Sorteando ganador #${nextPosition}...`);
    const formData = new FormData();
    formData.set("csrf", csrf);
    formData.set("clientSeed", client);
    const result = await drawLiveAction(formData);
    if (!result.ok) {
      setRolling(false);
      setStatus("Listo para sortear");
      setError(result.error);
      return;
    }
    setSeed(result.clientSeed);
    await revealWinner(result.winner, result.winners, winners);
    setRolling(false);
  }

  async function redrawPosition(position: number) {
    if (rolling) {
      return;
    }
    const client = seed.trim();
    if (!client) {
      setError("Ingresa la semilla pública del vivo.");
      return;
    }
    const kept = winners.filter((winner) => winner.position < position);
    setError(null);
    setRolling(true);
    setComplete(false);
    setCanClose(false);
    setWinners(kept);
    setStatus(`Volviendo a sortear #${position}...`);
    const formData = new FormData();
    formData.set("csrf", csrf);
    formData.set("clientSeed", client);
    formData.set("position", String(position));
    const result = await redrawLiveAction(formData);
    if (!result.ok) {
      setWinners(winners);
      setComplete(winners.length >= winnerCount);
      setCanClose(winners.length >= winnerCount);
      setRolling(false);
      setStatus(winners.length >= winnerCount ? "Sorteo finalizado" : "Listo para sortear");
      setError(result.error);
      return;
    }
    setSeed(result.clientSeed);
    await revealWinner(result.winner, result.winners, kept);
    setRolling(false);
  }

  async function closeRaffle() {
    if (rolling || !canClose) {
      return;
    }
    setError(null);
    const formData = new FormData();
    formData.set("csrf", csrf);
    const result = await closeLiveAction(formData);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/admin/sorteo");
    router.refresh();
  }

  return (
    <main className={`live-stage${rolling ? " is-rolling" : ""}`}>
      <canvas ref={canvasRef} className="live-confetti" aria-hidden="true" />
      <div className="live-glow" aria-hidden="true" />

      <header className="live-head">
        <div className="live-brand">
          <span className="live-pill">
            <span className="live-dot" />
            En vivo
          </span>
          <h1>{raffleName}</h1>
        </div>
        <Link href="/admin/sorteo" className="live-back">
          Volver
        </Link>
      </header>

      <section className="live-main">
        <div className={`live-card${rolling ? " is-rolling" : ""}`}>
          <p className={`live-status${rolling || winners.length > 0 ? " is-hot" : ""}`}>{status}</p>
          <div className="live-display">
            <p className="live-winner-name">{displayName}</p>
            <p className="live-winner-ticket">{displayTicket}</p>
          </div>

          {!drawReady ? (
            <p className="live-help">Cierra las ventas y publica el hash para empezar el sorteo.</p>
          ) : null}

          {drawReady && !clientSeed && !complete ? (
            <label className="live-seed">
              Semilla del vivo
              <input
                value={seed}
                onChange={(event) => setSeed(event.target.value)}
                required
                disabled={rolling}
              />
            </label>
          ) : null}

          {error ? (
            <p className="live-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="button" className="live-draw-btn" onClick={() => void startDraw()} disabled={!canStart}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14.752 11.168l-3.197-2.132A1 1 0 0 0 10 9.87v4.263a1 1 0 0 0 1.555.832l3.197-2.132a1 1 0 0 0 0-1.664z" />
              <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
            </svg>
            {buttonLabel}
          </button>

          {canClose ? (
            <button type="button" className="live-close-btn" onClick={() => void closeRaffle()} disabled={rolling}>
              Cerrar sorteo
            </button>
          ) : null}
        </div>

        <section className="live-board">
          <div className="live-board-head">
            <h2>Ganadores</h2>
            <span>
              {winners.length} / {winnerCount} revelados
            </span>
          </div>
          <div className="live-winners">
            {Array.from({ length: Math.max(winnerCount, 0) }, (_, index) => {
              const winner = winners[index];
              return winner ? (
                <article key={winner.ticketId} className="live-winner-card is-filled">
                  <span className="live-winner-pos">#{winner.position}</span>
                  <div>
                    <p>{winner.customerName}</p>
                    <small>Boleto #{winner.ticketNumber}</small>
                    <button
                      type="button"
                      className="live-redraw-btn"
                      onClick={() => void redrawPosition(winner.position)}
                      disabled={rolling}
                    >
                      Volver a sortear #{winner.position}
                    </button>
                  </div>
                </article>
              ) : (
                <article key={`empty-${index + 1}`} className="live-winner-card">
                  <span className="live-winner-pos">#{index + 1}</span>
                  <p>Esperando ganador...</p>
                </article>
              );
            })}
          </div>
        </section>
      </section>
    </main>
  );
}
