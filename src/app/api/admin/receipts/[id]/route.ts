import { cookies } from "next/headers";
import { ACCESS_COOKIE, readAdminId } from "@/composition/admin-session";
import { loadReceiptFile } from "@/composition/commerce";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const jar = await cookies();
  const adminId = await readAdminId(jar.get(ACCESS_COOKIE)?.value);
  if (!adminId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const file = await loadReceiptFile(id);
  if (!file) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return new Response(Buffer.from(file.bytes), {
    headers: {
      "Content-Type": file.receipt.mimeType,
      "Content-Disposition": `inline; filename="${file.receipt.fileName}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
