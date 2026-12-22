import { seedAdmin } from "@/composition/admin-session";
import { closeMongoClient } from "@/shared/infrastructure/mongo/client";

const admin = await seedAdmin();
console.log(`Admin listo: ${admin.username}`);
await closeMongoClient();
