import { RegisterCustomer } from "@/modules/customers/application/register-customer";
import { customerFullName } from "@/modules/customers/domain/customer";
import { CommitDraw } from "@/modules/draws/application/commit-draw";
import { DrawNextWinner } from "@/modules/draws/application/draw-next-winner";
import { ScheduleOrderJobs } from "@/modules/jobs/application/schedule-order-jobs";
import { ProcessDueJobs } from "@/modules/jobs/application/process-due-jobs";
import { formatAccountMessage } from "@/modules/messaging/application/format-account-message";
import { normalizePhone, parseEcuadorMobile } from "@/modules/messaging/domain/phone";
import {
  parseEvolutionWebhook,
  type EvolutionWebhookPayload,
} from "@/modules/messaging/infrastructure/evolution-webhook";
import { CreateOrder } from "@/modules/orders/application/create-order";
import { RegisterFreeEntry } from "@/modules/orders/application/register-free-entry";
import { ApproveOrder } from "@/modules/orders/application/approve-order";
import { RejectOrder } from "@/modules/orders/application/reject-order";
import { AttachReceipt } from "@/modules/payments/application/attach-receipt";
import { SaveBankAccount } from "@/modules/payments/application/save-bank-account";
import { ConfigureRaffle } from "@/modules/raffles/application/configure-raffle";
import { CloseRaffle } from "@/modules/raffles/application/close-raffle";
import { RedrawWinner } from "@/modules/draws/application/redraw-winner";
import {
  isFreeRaffle,
  isSalesOpen,
  raffleKind,
  raffleTicketsPerParticipant,
} from "@/modules/raffles/domain/raffle";
import type { RaffleKind } from "@/modules/raffles/domain/raffle";
import { IssueTickets } from "@/modules/tickets/application/issue-tickets";
import { VerifyTicket } from "@/modules/tickets/application/verify-ticket";
import { remainingTickets } from "@/modules/raffles/domain/raffle";
import { DomainError } from "@/shared/domain/errors";
import { padTicketNumber } from "@/shared/domain/ids";
import { hmacSha256Hex, safeEqual } from "@/shared/infrastructure/crypto";
import { optionalEnv, requireEnv } from "@/shared/infrastructure/env";
import { createId } from "@/shared/domain/ids";
import { createStore } from "@/composition/store";
import QRCode from "qrcode";

function registrationSecret(): string {
  return optionalEnv("JWT_SECRET", "dev-registration-secret");
}

export function signRegistrationToken(phone: string): string {
  const signature = hmacSha256Hex(registrationSecret(), phone);
  return Buffer.from(`${phone}.${signature}`).toString("base64url");
}

export function readRegistrationToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [phone, signature] = decoded.split(".");
    if (!phone || !signature) {
      return null;
    }
    const expected = hmacSha256Hex(registrationSecret(), phone);
    return safeEqual(signature, expected) ? phone : null;
  } catch {
    return null;
  }
}

export async function getRegistrationContext(token: string) {
  const phone = readRegistrationToken(token);
  if (!phone) {
    return null;
  }
  const store = await createStore();
  const customer = await store.customers.findByPhone(phone);
  const raffle = await store.raffles.findActive();
  const alreadyRegistered = Boolean(
    raffle &&
      customer &&
      (await store.orders.findApprovedForRaffle(raffle.id, customer.id, phone)),
  );
  return {
    phone,
    customer,
    alreadyRegistered,
    raffle: raffle
      ? {
          name: raffle.name,
          kind: raffleKind(raffle),
          ticketPriceCents: raffle.ticketPriceCents,
          ticketsPerParticipant: raffleTicketsPerParticipant(raffle),
          remaining: remainingTickets(raffle),
          selling: isSalesOpen(raffle, store.clock.now()),
        }
      : null,
  };
}

async function registerAndOrderForPhone(input: {
  phone: string;
  cedula: string;
  firstName: string;
  lastName: string;
  quantity: number;
}) {
  const store = await createStore();
  const customer = await new RegisterCustomer(store.customers, store.clock).execute({
    phone: input.phone,
    cedula: input.cedula,
    firstName: input.firstName,
    lastName: input.lastName,
  });
  const order = await new CreateOrder(
    store.customers,
    store.raffles,
    store.orders,
    store.clock,
  ).execute({ phone: input.phone, quantity: input.quantity });
  const accounts = await store.accounts.listActive();
  const message = formatAccountMessage({
    quantity: order.quantity,
    amountCents: order.amountCents,
    accounts,
  });
  await store.messaging.sendText(input.phone, message);
  await new ScheduleOrderJobs(store.jobs, store.clock).execute(order);
  return { customer, order, message };
}

async function registerFreeForPhone(input: {
  phone: string;
  cedula: string;
  firstName: string;
  lastName: string;
}) {
  const store = await createStore();
  const customer = await new RegisterCustomer(store.customers, store.clock).execute({
    phone: input.phone,
    cedula: input.cedula,
    firstName: input.firstName,
    lastName: input.lastName,
  });
  const issuer = new IssueTickets(store.raffles, store.tickets, store.clock);
  const result = await new RegisterFreeEntry(
    store.customers,
    store.raffles,
    store.orders,
    issuer,
    store.clock,
  ).execute({ phone: input.phone });
  const raffle = await store.raffles.findById(result.order.raffleId);

  try {
    await deliverTicketPdf(
      {
        phone: input.phone,
        raffleName: raffle?.name ?? "Sorteo",
        tickets: result.tickets,
        messaging: store.messaging,
        ticketPdfs: store.ticketPdfs,
      },
      "Tu registro fue confirmado. Ya te enviamos tus boletos.",
    );
  } catch (error) {
    if (error instanceof DomainError && error.code === "TICKET_DELIVERY_FAILED") {
      throw new DomainError(
        "Tu registro quedó guardado, pero no pudimos enviar el PDF.",
        "TICKET_DELIVERY_FAILED",
      );
    }
    throw error;
  }

  return { customer, order: result.order, tickets: result.tickets };
}

export async function registerAndOrder(input: {
  token: string;
  cedula: string;
  firstName: string;
  lastName: string;
  quantity: number;
}) {
  const phone = readRegistrationToken(input.token);
  if (!phone) {
    throw new DomainError("Este enlace ya no sirve.", "INVALID_TOKEN");
  }
  return registerAndOrderForPhone({ ...input, phone });
}

export async function registerFree(input: {
  token: string;
  cedula: string;
  firstName: string;
  lastName: string;
}) {
  const phone = readRegistrationToken(input.token);
  if (!phone) {
    throw new DomainError("Este enlace ya no sirve.", "INVALID_TOKEN");
  }
  return registerFreeForPhone({ ...input, phone });
}

export function publicRegistrationUrl() {
  return `${optionalEnv("APP_PUBLIC_URL", "http://localhost:3000")}/registro`;
}

export async function getPublicRegistration() {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  if (!raffle) {
    return {
      name: "",
      kind: "paid" as const,
      ticketPriceCents: 0,
      ticketsPerParticipant: 1,
      remaining: 0,
      selling: false,
      free: false,
      hasRaffle: false,
    };
  }
  const selling = isSalesOpen(raffle, store.clock.now()) && remainingTickets(raffle) > 0;
  return {
    name: raffle.name,
    kind: raffleKind(raffle),
    ticketPriceCents: raffle.ticketPriceCents,
    ticketsPerParticipant: raffleTicketsPerParticipant(raffle),
    remaining: remainingTickets(raffle),
    selling,
    free: isFreeRaffle(raffle),
    hasRaffle: true,
  };
}

export async function registerPublic(input: {
  phone: string;
  cedula: string;
  firstName: string;
  lastName: string;
  quantity: number;
}) {
  const phone = parseEcuadorMobile(input.phone);
  if (!phone) {
    throw new DomainError(
      "El celular debe ser un número ecuatoriano válido, por ejemplo 0991234567.",
      "INVALID_PHONE",
    );
  }

  const store = await createStore();
  const raffle = await store.raffles.findActive();
  if (!raffle || !isSalesOpen(raffle, store.clock.now())) {
    throw new DomainError(
      raffle && isFreeRaffle(raffle) ? "El registro ya cerró." : "La venta ya cerró.",
      "RAFFLE_CLOSED",
    );
  }

  if (isFreeRaffle(raffle)) {
    return registerFreeForPhone({
      phone,
      cedula: input.cedula,
      firstName: input.firstName,
      lastName: input.lastName,
    });
  }

  return registerAndOrderForPhone({
    phone,
    cedula: input.cedula,
    firstName: input.firstName,
    lastName: input.lastName,
    quantity: input.quantity,
  });
}

export async function handleInboundText(phoneRaw: string, providerMessageId: string, text: string) {
  const phone = normalizePhone(phoneRaw);
  const store = await createStore();
  const fresh = await store.inbound.remember(providerMessageId, store.clock.now());
  if (!fresh) {
    return;
  }

  const customer = await store.customers.findByPhone(phone);
  const raffle = await store.raffles.findActive();
  const free = Boolean(raffle && isFreeRaffle(raffle));
  const token = signRegistrationToken(phone);
  const url = `${optionalEnv("APP_PUBLIC_URL", "http://localhost:3000")}/r/${token}`;
  if (!customer) {
    await store.messaging.sendLinkButton(phone, {
      body: free
        ? "Para registrarte en el sorteo, pulsa el botón y completa tus datos."
        : "Para comprar boletos, pulsa el botón y completa tus datos.",
      buttonTitle: free ? "Registrarme" : "Comprar boletos",
      url,
    });
    return;
  }

  await store.messaging.sendLinkButton(phone, {
    body: free
      ? `Hola ${customerFullName(customer)}. Pulsa el botón para confirmar o editar tus datos y registrarte.`
      : `Hola ${customerFullName(customer)}. Pulsa el botón para confirmar o editar tus datos y comprar boletos.`,
    buttonTitle: free ? "Registrarme" : "Comprar boletos",
    url,
  });
  void text;
}

export async function handleEvolutionWebhook(payload: unknown) {
  const events = parseEvolutionWebhook(payload as EvolutionWebhookPayload);
  for (const event of events) {
    if (event.media) {
      await handleInboundMedia({
        phoneRaw: event.phone,
        providerMessageId: event.providerMessageId,
        mediaId: event.providerMessageId,
        mimeType: event.media.mimeType,
      });
      continue;
    }
    if (event.text) {
      await handleInboundText(event.phone, event.providerMessageId, event.text);
    }
  }
}

export async function handleInboundMedia(input: {
  phoneRaw: string;
  providerMessageId: string;
  mediaId: string;
  mimeType: string;
}) {
  const phone = normalizePhone(input.phoneRaw);
  const store = await createStore();
  const fresh = await store.inbound.remember(input.providerMessageId, store.clock.now());
  if (!fresh) {
    return;
  }

  const downloaded = await store.messaging.downloadMedia(input.mediaId);
  await new AttachReceipt(
    store.orders,
    store.receipts,
    store.receiptStorage,
    store.jobs,
    store.clock,
  ).execute({
    phone,
    bytes: downloaded.bytes,
    mimeType: input.mimeType || downloaded.mimeType,
  });
  await store.messaging.sendText(phone, "Recibimos tu comprobante. Lo revisaremos antes de emitir los boletos.");
}

export async function listAdminOrders() {
  const store = await createStore();
  const orders = await store.orders.list();
  const customers = await store.customers.list();
  const receipts = await store.receipts.list();
  const byCustomer = new Map(customers.map((customer) => [customer.id, customer]));
  const byOrder = new Map(receipts.map((receipt) => [receipt.orderId, receipt]));
  return orders.map((order) => ({
    ...order,
    customer: byCustomer.get(order.customerId) ?? null,
    receipt: byOrder.get(order.id) ?? null,
  }));
}

export async function listAdminTickets() {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  const tickets = raffle ? await store.tickets.listByRaffle(raffle.id) : [];
  const customers = await store.customers.list();
  const byCustomer = new Map(customers.map((customer) => [customer.id, customer]));
  return tickets.map((ticket) => ({
    ...ticket,
    customer: byCustomer.get(ticket.customerId) ?? null,
  }));
}

export async function saveRaffle(input: {
  name: string;
  kind: RaffleKind;
  ticketPriceCents: number;
  ticketsPerParticipant: number;
  totalTickets: number;
  winnerCount: number;
  salesStartAt: Date;
  salesEndAt: Date;
  drawAt: Date;
  actorId: string;
}) {
  const store = await createStore();
  const raffle = await new ConfigureRaffle(store.raffles, store.clock).execute(input);
  await store.audits.append({
    id: createId(),
    actorId: input.actorId,
    action: "configure_raffle",
    detail: raffle.name,
    ip: null,
    createdAt: store.clock.now(),
  });
  return raffle;
}

export async function saveAccount(input: {
  id?: string;
  bankName: string;
  accountType: "ahorros" | "corriente";
  holderName: string;
  holderCedula: string;
  accountNumber: string;
  active: boolean;
  actorId: string;
}) {
  const store = await createStore();
  const account = await new SaveBankAccount(store.accounts, store.clock).execute(input);
  await store.audits.append({
    id: createId(),
    actorId: input.actorId,
    action: "save_account",
    detail: account.bankName,
    ip: null,
    createdAt: store.clock.now(),
  });
  return account;
}

export async function reviewOrder(orderId: string, decision: "approve" | "reject", actorId: string) {
  const store = await createStore();
  if (decision === "reject") {
    await new RejectOrder(store.orders, store.jobs, store.clock).execute(orderId);
    const order = await store.orders.findById(orderId);
    if (order) {
      await store.messaging.sendText(order.phone, "No pudimos validar tu transferencia. La compra fue rechazada.");
    }
    await store.audits.append({
      id: createId(),
      actorId,
      action: "reject_order",
      detail: orderId,
      ip: null,
      createdAt: store.clock.now(),
    });
    return;
  }

  const issuer = new IssueTickets(store.raffles, store.tickets, store.clock);
  const result = await new ApproveOrder(store.orders, store.jobs, issuer, store.clock).execute(orderId);
  const raffle = await store.raffles.findById(result.order.raffleId);
  await deliverApprovedTickets({
    phone: result.order.phone,
    raffleName: raffle?.name ?? "Sorteo",
    tickets: result.tickets,
    messaging: store.messaging,
    ticketPdfs: store.ticketPdfs,
  });
  await store.audits.append({
    id: createId(),
    actorId,
    action: "approve_order",
    detail: orderId,
    ip: null,
    createdAt: store.clock.now(),
  });
}

export async function loadReceiptFile(receiptId: string) {
  const store = await createStore();
  const receipt = await store.receipts.findById(receiptId);
  if (!receipt) {
    return null;
  }
  const bytes = await store.receiptStorage.read(receipt.storagePath);
  return { receipt, bytes };
}

export async function getPublicHome() {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  return {
    name: raffle?.name ?? "",
    hasRaffle: Boolean(raffle),
    free: Boolean(raffle && isFreeRaffle(raffle)),
    selling: Boolean(raffle && isSalesOpen(raffle, store.clock.now()) && remainingTickets(raffle) > 0),
  };
}

export async function getRaffleDashboard() {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  const draw = raffle ? await store.draws.findByRaffleId(raffle.id) : null;
  const accounts = await store.accounts.list();
  const archived = await store.raffles.listArchived();
  const history = await Promise.all(
    archived.map(async (item) => ({
      raffle: item,
      winners: (await store.draws.findByRaffleId(item.id))?.winners ?? [],
    })),
  );
  return { raffle, draw, accounts, history };
}

export async function closeActiveRaffle(actorId: string) {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  if (!raffle) {
    throw new Error("No hay sorteo.");
  }
  const closed = await new CloseRaffle(store.raffles, store.draws, store.clock).execute(raffle.id);
  await store.audits.append({
    id: createId(),
    actorId,
    action: "close_raffle",
    detail: closed.name,
    ip: null,
    createdAt: store.clock.now(),
  });
  return closed;
}

export async function commitRaffleDraw(actorId: string) {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  if (!raffle) {
    throw new Error("No hay sorteo.");
  }
  const draw = await new CommitDraw(
    store.raffles,
    store.tickets,
    store.draws,
    store.seeds,
    store.clock,
  ).execute(raffle.id);
  await store.audits.append({
    id: createId(),
    actorId,
    action: "commit_draw",
    detail: draw.commitHash,
    ip: null,
    createdAt: store.clock.now(),
  });
  return draw;
}

export type LiveParticipant = {
  ticket: string;
  name: string;
};

export type LiveWinner = {
  position: number;
  ticketId: string;
  ticketNumber: string;
  customerName: string;
};

export async function getLiveDrawStage() {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  const draw = raffle ? await store.draws.findByRaffleId(raffle.id) : null;
  const tickets = raffle ? await store.tickets.listByRaffle(raffle.id) : [];
  const customers = await store.customers.list();
  const byCustomer = new Map(customers.map((customer) => [customer.id, customer]));
  const byNumber = new Map(tickets.map((ticket) => [ticket.number, ticket]));
  const numbers = draw?.entries ?? tickets.map((ticket) => ticket.number).sort();

  return {
    raffleName: raffle?.name ?? "Sorteo",
    winnerCount: raffle?.winnerCount ?? 0,
    clientSeed: draw?.clientSeed ?? null,
    winners: (draw?.winners ?? []).map((winner) => ({
      position: winner.position,
      ticketId: winner.ticketId,
      ticketNumber: winner.ticketNumber,
      customerName: winner.customerName,
    })),
    participants: numbers.map((number) => {
      const ticket = byNumber.get(number);
      const customer = ticket ? byCustomer.get(ticket.customerId) : null;
      return {
        ticket: number,
        name: customer ? customerFullName(customer) : "Participante",
      };
    }),
    drawReady: Boolean(draw),
    drawComplete: Boolean(raffle && draw && draw.winners.length >= raffle.winnerCount),
    canClose: Boolean(raffle && draw && draw.winners.length >= raffle.winnerCount),
  };
}

export async function redrawWinner(position: number, clientSeed: string, actorId: string) {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  if (!raffle) {
    throw new Error("No hay sorteo.");
  }
  const draw = await new RedrawWinner(
    store.raffles,
    store.tickets,
    store.customers,
    store.draws,
    store.clock,
  ).execute({ raffleId: raffle.id, position, clientSeed });
  await store.audits.append({
    id: createId(),
    actorId,
    action: "redraw_winner",
    detail: `${position}:${draw.winners.at(-1)?.ticketNumber ?? ""}`,
    ip: null,
    createdAt: store.clock.now(),
  });
  return draw;
}

export async function drawWinner(clientSeed: string, actorId: string) {
  const store = await createStore();
  const raffle = await store.raffles.findActive();
  if (!raffle) {
    throw new Error("No hay sorteo.");
  }
  const draw = await new DrawNextWinner(
    store.raffles,
    store.tickets,
    store.customers,
    store.draws,
    store.clock,
  ).execute({ raffleId: raffle.id, clientSeed });
  await store.audits.append({
    id: createId(),
    actorId,
    action: "draw_winner",
    detail: draw.winners.at(-1)?.ticketNumber ?? "",
    ip: null,
    createdAt: store.clock.now(),
  });
  return draw;
}

export async function publicDraw() {
  const store = await createStore();
  const active = await store.raffles.findActive();
  const activeDraw = active ? await store.draws.findByRaffleId(active.id) : null;
  const archived = activeDraw ? null : ((await store.raffles.listArchived())[0] ?? null);
  const raffle = activeDraw ? active : archived;
  const draw = activeDraw ?? (archived ? await store.draws.findByRaffleId(archived.id) : null);
  if (!raffle || !draw) {
    return null;
  }
  const revealed = draw.status !== "committed";
  return {
    raffleName: raffle.name,
    winnerCount: raffle.winnerCount,
    entriesHash: draw.entriesHash,
    commitHash: draw.commitHash,
    serverSeed: revealed ? draw.serverSeed : null,
    clientSeed: draw.clientSeed,
    entries: draw.entries,
    winners: draw.winners,
    redraws: draw.redraws ?? [],
    status: draw.status,
  };
}

export async function verifyPublicTicket(publicId: string) {
  const store = await createStore();
  return new VerifyTicket(store.tickets, store.customers).execute(publicId);
}

export function ticketVerifyUrl(publicId: string) {
  return `${optionalEnv("APP_PUBLIC_URL", "http://localhost:3000")}/verificar?t=${publicId}`;
}

export function ticketsPdfFilename(raffleName: string) {
  const slug =
    raffleName
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "sorteo";
  return `${slug}-boletos.pdf`;
}

type TicketDeliveryInput = {
  phone: string;
  raffleName: string;
  tickets: Array<{ number: string; publicId: string }>;
  messaging: {
    sendText(to: string, body: string): Promise<void>;
    sendDocument(
      to: string,
      document: { bytes: Uint8Array; mimeType: string; filename: string; caption?: string },
    ): Promise<void>;
  };
  ticketPdfs: {
    render(input: {
      raffleName: string;
      tickets: Array<{ ticketNumber: string; verifyUrl: string }>;
    }): Promise<Uint8Array>;
  };
};

async function deliverTicketPdf(input: TicketDeliveryInput, intro: string) {
  await input.messaging.sendText(input.phone, intro);

  try {
    const bytes = await input.ticketPdfs.render({
      raffleName: input.raffleName,
      tickets: input.tickets.map((ticket) => ({
        ticketNumber: ticket.number,
        verifyUrl: ticketVerifyUrl(ticket.publicId),
      })),
    });
    await input.messaging.sendDocument(input.phone, {
      bytes,
      mimeType: "application/pdf",
      filename: ticketsPdfFilename(input.raffleName),
      caption: "Tus boletos",
    });
  } catch (error) {
    console.error(error);
    throw new DomainError("No se pudieron enviar los boletos.", "TICKET_DELIVERY_FAILED");
  }
}

export async function deliverApprovedTickets(input: TicketDeliveryInput) {
  await deliverTicketPdf(
    input,
    "Tu transferencia fue aprobada. Ya te enviamos tus boletos.",
  );
}

export async function resendOrderTickets(orderId: string, actorId: string) {
  const store = await createStore();
  const order = await store.orders.findById(orderId);
  if (!order || order.status !== "approved") {
    throw new DomainError("El pedido no tiene boletos para reenviar.", "ORDER_NOT_APPROVED");
  }

  const tickets = await store.tickets.listByOrder(orderId);
  if (tickets.length === 0) {
    throw new DomainError("El pedido no tiene boletos para reenviar.", "TICKETS_NOT_FOUND");
  }

  const raffle = await store.raffles.findById(order.raffleId);
  await deliverTicketPdf(
    {
      phone: order.phone,
      raffleName: raffle?.name ?? "Sorteo",
      tickets,
      messaging: store.messaging,
      ticketPdfs: store.ticketPdfs,
    },
    "Te reenviamos tus boletos.",
  );
  await store.audits.append({
    id: createId(),
    actorId,
    action: "resend_tickets",
    detail: orderId,
    ip: null,
    createdAt: store.clock.now(),
  });
}

export async function ticketQrDataUrl(publicId: string) {
  return QRCode.toDataURL(ticketVerifyUrl(publicId), { margin: 1, width: 280 });
}

export async function processJobs() {
  const store = await createStore();
  return new ProcessDueJobs(store.jobs, store.orders, store.messaging, store.clock).execute();
}

export function webhookSecretMatches(header: string | null): boolean {
  const expected = optionalEnv("WHAPI_WEBHOOK_SECRET");
  if (!expected) {
    return process.env.NODE_ENV !== "production";
  }
  return Boolean(header && safeEqual(header, expected));
}

export function evolutionWebhookSecretMatches(header: string | null): boolean {
  const expected = optionalEnv("EVOLUTION_WEBHOOK_SECRET");
  if (!expected) {
    return process.env.NODE_ENV !== "production";
  }
  return Boolean(header && safeEqual(header, expected));
}

export function requireJwtConfigured(): void {
  requireEnv("JWT_SECRET");
}

export { padTicketNumber };
