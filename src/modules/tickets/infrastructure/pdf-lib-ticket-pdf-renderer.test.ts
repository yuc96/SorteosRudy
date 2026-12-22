import { describe, expect, test } from "bun:test";
import { PDFDocument } from "pdf-lib";
import { PdfLibTicketPdfRenderer } from "./pdf-lib-ticket-pdf-renderer";

describe("PdfLibTicketPdfRenderer", () => {
  test("builds a PDF with one page per ticket", async () => {
    const bytes = await new PdfLibTicketPdfRenderer().render({
      raffleName: "Sorteo Navidad",
      tickets: [
        { ticketNumber: "0001", verifyUrl: "https://example.test/verificar?t=abc" },
        { ticketNumber: "0002", verifyUrl: "https://example.test/verificar?t=def" },
      ],
    });

    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("%PDF");
    expect(bytes.byteLength).toBeGreaterThan(500);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(2);
  });
});
