import { MongoAdminRepository } from "@/modules/admin/infrastructure/mongo-admin-repository";
import { MongoAuditLogRepository } from "@/modules/admin/infrastructure/mongo-audit-log-repository";
import { MongoRefreshTokenRepository } from "@/modules/admin/infrastructure/mongo-refresh-token-repository";
import { ArgonPasswordHasher } from "@/modules/admin/infrastructure/argon-password-hasher";
import { MongoCustomerRepository } from "@/modules/customers/infrastructure/mongo-customer-repository";
import { MongoDrawRepository } from "@/modules/draws/infrastructure/mongo-draw-repository";
import { CryptoSeedGenerator } from "@/modules/draws/infrastructure/crypto-seed-generator";
import { MongoJobRepository } from "@/modules/jobs/infrastructure/mongo-job-repository";
import { ConsoleMessagingAdapter } from "@/modules/messaging/infrastructure/console-messaging-adapter";
import { EvolutionMessagingAdapter } from "@/modules/messaging/infrastructure/evolution-messaging-adapter";
import { MongoInboundMessageRepository } from "@/modules/messaging/infrastructure/mongo-inbound-message-repository";
import { WhapiMessagingAdapter } from "@/modules/messaging/infrastructure/whapi-messaging-adapter";
import { MongoOrderRepository } from "@/modules/orders/infrastructure/mongo-order-repository";
import { MongoBankAccountRepository } from "@/modules/payments/infrastructure/mongo-bank-account-repository";
import { DiskReceiptStorage } from "@/modules/payments/infrastructure/disk-receipt-storage";
import { MongoReceiptRepository } from "@/modules/payments/infrastructure/mongo-receipt-repository";
import { MongoRaffleRepository } from "@/modules/raffles/infrastructure/mongo-raffle-repository";
import { MongoTicketRepository } from "@/modules/tickets/infrastructure/mongo-ticket-repository";
import { PdfLibTicketPdfRenderer } from "@/modules/tickets/infrastructure/pdf-lib-ticket-pdf-renderer";
import { systemClock } from "@/shared/domain/clock";
import { optionalEnv } from "@/shared/infrastructure/env";
import { ensureIndexes } from "@/shared/infrastructure/mongo/indexes";
import { getMongoDb } from "@/shared/infrastructure/mongo/client";

export async function createStore() {
  const db = await getMongoDb();
  await ensureIndexes(db);
  const provider = optionalEnv("MESSAGING_PROVIDER", "console");

  return {
    clock: systemClock,
    admins: new MongoAdminRepository(db),
    refreshTokens: new MongoRefreshTokenRepository(db),
    audits: new MongoAuditLogRepository(db),
    passwords: new ArgonPasswordHasher(),
    customers: new MongoCustomerRepository(db),
    raffles: new MongoRaffleRepository(db),
    orders: new MongoOrderRepository(db),
    accounts: new MongoBankAccountRepository(db),
    receipts: new MongoReceiptRepository(db),
    receiptStorage: new DiskReceiptStorage(),
    tickets: new MongoTicketRepository(db),
    ticketPdfs: new PdfLibTicketPdfRenderer(),
    draws: new MongoDrawRepository(db),
    seeds: new CryptoSeedGenerator(),
    jobs: new MongoJobRepository(db),
    inbound: new MongoInboundMessageRepository(db),
    messaging:
      provider === "evolution"
        ? new EvolutionMessagingAdapter()
        : provider === "whapi"
          ? new WhapiMessagingAdapter()
          : new ConsoleMessagingAdapter(),
  };
}

export type AppStore = Awaited<ReturnType<typeof createStore>>;
