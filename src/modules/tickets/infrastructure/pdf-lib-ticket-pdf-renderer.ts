import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import type { TicketPdfInput, TicketPdfRenderer } from "@/modules/tickets/domain/ports/ticket-pdf-renderer";

function pdfSafe(text: string) {
  return text.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "").trim() || "Sorteo";
}

async function drawTicketPage(
  pdf: PDFDocument,
  page: PDFPage,
  fonts: { title: PDFFont; body: PDFFont },
  raffleName: string,
  ticketNumber: string,
  verifyUrl: string,
) {
  const qrPng = await QRCode.toBuffer(verifyUrl, {
    type: "png",
    width: 280,
    margin: 1,
  });
  const qr = await pdf.embedPng(qrPng);

  page.drawText(raffleName, {
    x: 40,
    y: 530,
    size: 20,
    font: fonts.title,
    color: rgb(0.06, 0.09, 0.16),
  });
  page.drawText("Boleto", {
    x: 40,
    y: 490,
    size: 12,
    font: fonts.body,
    color: rgb(0.28, 0.33, 0.41),
  });
  page.drawText(ticketNumber, {
    x: 40,
    y: 450,
    size: 36,
    font: fonts.title,
    color: rgb(0.06, 0.09, 0.16),
  });
  page.drawImage(qr, {
    x: 70,
    y: 120,
    width: 280,
    height: 280,
  });
}

export class PdfLibTicketPdfRenderer implements TicketPdfRenderer {
  async render(input: TicketPdfInput): Promise<Uint8Array> {
    if (input.tickets.length === 0) {
      throw new Error("No hay boletos para generar el PDF.");
    }

    const pdf = await PDFDocument.create();
    const fonts = {
      title: await pdf.embedFont(StandardFonts.HelveticaBold),
      body: await pdf.embedFont(StandardFonts.Helvetica),
    };
    const raffleName = pdfSafe(input.raffleName);

    for (const ticket of input.tickets) {
      const page = pdf.addPage([420, 595]);
      await drawTicketPage(
        pdf,
        page,
        fonts,
        raffleName,
        pdfSafe(ticket.ticketNumber),
        ticket.verifyUrl,
      );
    }

    return pdf.save();
  }
}
