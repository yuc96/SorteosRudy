"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { seedAdmin } from "@/composition/admin-session";
import {
  closeActiveRaffle,
  commitRaffleDraw,
  drawWinner,
  redrawWinner,
  resendOrderTickets,
  reviewOrder,
  saveAccount,
  saveRaffle,
} from "@/composition/commerce";
import { parseEcuadorDateTime } from "@/shared/domain/ecuador-time";
import { adminActionError, assertCsrf, requireAdminId, signIn, signOut } from "./session";

export async function loginAction(_state: { error: string } | null, formData: FormData) {
  try {
    await seedAdmin();
    const headerStore = await headers();
    await signIn(
      String(formData.get("username") ?? ""),
      String(formData.get("password") ?? ""),
      headerStore.get("x-forwarded-for"),
    );
  } catch (error) {
    return {
      error: adminActionError(error, "No se pudo iniciar sesión."),
    };
  }

  redirect("/admin");
}

export async function logoutAction(formData: FormData) {
  await assertCsrf(formData);
  await signOut();
  redirect("/admin/login");
}

export async function raffleAction(_state: { error: string } | null, formData: FormData) {
  try {
    await assertCsrf(formData);
    const actorId = await requireAdminId();
    const kind = formData.get("kind") === "free" ? "free" : "paid";
    await saveRaffle({
      actorId,
      name: String(formData.get("name") ?? "Sorteo"),
      kind,
      ticketPriceCents: kind === "free" ? 0 : Math.round(Number(formData.get("price")) * 100),
      ticketsPerParticipant: kind === "free" ? Number(formData.get("ticketsPerParticipant") ?? 1) : 1,
      totalTickets: Number(formData.get("total")),
      winnerCount: Number(formData.get("winners")),
      salesStartAt: parseEcuadorDateTime(String(formData.get("salesStartAt") ?? "")),
      salesEndAt: parseEcuadorDateTime(String(formData.get("salesEndAt") ?? "")),
      drawAt: parseEcuadorDateTime(String(formData.get("drawAt") ?? "")),
    });
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return {
      error: adminActionError(error, "No se pudo guardar el sorteo."),
    };
  }

  revalidatePath("/admin/sorteo");
  redirect("/admin/sorteo?guardado=1");
}

export async function accountAction(formData: FormData) {
  await assertCsrf(formData);
  const actorId = await requireAdminId();
  await saveAccount({
    actorId,
    bankName: String(formData.get("bankName") ?? ""),
    accountType: formData.get("accountType") === "corriente" ? "corriente" : "ahorros",
    holderName: String(formData.get("holderName") ?? ""),
    holderCedula: String(formData.get("holderCedula") ?? ""),
    accountNumber: String(formData.get("accountNumber") ?? ""),
    active: formData.get("active") === "on",
  });
  redirect("/admin/cuentas");
}

export async function reviewAction(formData: FormData) {
  try {
    await assertCsrf(formData);
    const actorId = await requireAdminId();
    const decision = formData.get("decision") === "reject" ? "reject" : "approve";
    await reviewOrder(String(formData.get("orderId") ?? ""), decision, actorId);
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    redirect(
      `/admin?aviso=${encodeURIComponent(adminActionError(error, "No se pudieron enviar los boletos."))}`,
    );
  }

  redirect("/admin");
}

export async function resendTicketsAction(formData: FormData) {
  try {
    await assertCsrf(formData);
    const actorId = await requireAdminId();
    await resendOrderTickets(String(formData.get("orderId") ?? ""), actorId);
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    redirect(
      `/admin?aviso=${encodeURIComponent(adminActionError(error, "No se pudieron reenviar los boletos."))}`,
    );
  }

  redirect("/admin?aviso=" + encodeURIComponent("Boletos reenviados."));
}

export async function commitDrawAction(formData: FormData) {
  await assertCsrf(formData);
  const actorId = await requireAdminId();
  await commitRaffleDraw(actorId);
  redirect("/admin/sorteo");
}

export async function drawAction(formData: FormData) {
  await assertCsrf(formData);
  const actorId = await requireAdminId();
  await drawWinner(String(formData.get("clientSeed") ?? ""), actorId);
  const returnTo = String(formData.get("returnTo") ?? "");
  redirect(returnTo === "/admin/sorteo" ? "/admin/sorteo" : "/admin/sorteo/vivo");
}

export async function closeRaffleAction(_state: { error: string } | null, formData: FormData) {
  try {
    await assertCsrf(formData);
    const actorId = await requireAdminId();
    await closeActiveRaffle(actorId);
  } catch (error) {
    unstable_rethrow(error);
    return {
      error: adminActionError(error, "No se pudo cerrar el sorteo."),
    };
  }

  redirect("/admin/sorteo");
}

export async function closeLiveAction(formData: FormData) {
  try {
    await assertCsrf(formData);
    const actorId = await requireAdminId();
    await closeActiveRaffle(actorId);
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: adminActionError(error, "No se pudo cerrar el sorteo."),
    };
  }
}

export async function redrawLiveAction(formData: FormData) {
  try {
    await assertCsrf(formData);
    const actorId = await requireAdminId();
    const draw = await redrawWinner(
      Number(formData.get("position")),
      String(formData.get("clientSeed") ?? ""),
      actorId,
    );
    const winner = draw.winners.at(-1);
    if (!winner) {
      return { ok: false as const, error: "No se pudo volver a sortear." };
    }
    return {
      ok: true as const,
      clientSeed: draw.clientSeed ?? "",
      winner: {
        position: winner.position,
        ticketId: winner.ticketId,
        ticketNumber: winner.ticketNumber,
        customerName: winner.customerName,
      },
      winners: draw.winners.map((item) => ({
        position: item.position,
        ticketId: item.ticketId,
        ticketNumber: item.ticketNumber,
        customerName: item.customerName,
      })),
    };
  } catch (error) {
    return {
      ok: false as const,
      error: adminActionError(error, "No se pudo volver a sortear."),
    };
  }
}

export async function drawLiveAction(formData: FormData) {
  try {
    await assertCsrf(formData);
    const actorId = await requireAdminId();
    const draw = await drawWinner(String(formData.get("clientSeed") ?? ""), actorId);
    const winner = draw.winners.at(-1);
    if (!winner) {
      return { ok: false as const, error: "No se pudo revelar el ganador." };
    }
    return {
      ok: true as const,
      clientSeed: draw.clientSeed ?? "",
      winner: {
        position: winner.position,
        ticketId: winner.ticketId,
        ticketNumber: winner.ticketNumber,
        customerName: winner.customerName,
      },
      winners: draw.winners.map((item) => ({
        position: item.position,
        ticketId: item.ticketId,
        ticketNumber: item.ticketNumber,
        customerName: item.customerName,
      })),
    };
  } catch (error) {
    return {
      ok: false as const,
      error: adminActionError(error, "No se pudo sortear."),
    };
  }
}
