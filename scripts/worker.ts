import { processJobs } from "@/composition/commerce";

console.log("Worker de recordatorios activo");

while (true) {
  try {
    const processed = await processJobs();
    if (processed > 0) {
      console.log(`jobs=${processed}`);
    }
  } catch (error) {
    console.error(error);
  }
  await Bun.sleep(5000);
}
