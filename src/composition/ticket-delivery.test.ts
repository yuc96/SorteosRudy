import { describe, expect, test } from "bun:test";
import { deliverApprovedTickets } from "@/composition/commerce";
import { FakeMessagingAdapter } from "@/modules/messaging/infrastructure/fake-messaging-adapter";
import { PdfLibTicketPdfRenderer } from "@/modules/tickets/infrastructure/pdf-lib-ticket-pdf-renderer";

describe("deliverApprovedTickets", () => {
  test("sends one approval message and one PDF with every ticket", async () => {
    const messaging = new FakeMessagingAdapter();
    await deliverApprovedTickets({
      phone: "593999000111",
      raffleName: "Sorteo Navidad",
      tickets: [
        { number: "0001", publicId: "aaa" },
        { number: "0002", publicId: "bbb" },
      ],
      messaging,
      ticketPdfs: new PdfLibTicketPdfRenderer(),
    });

    expect(messaging.sent).toEqual([
      {
        to: "593999000111",
        body: "Tu transferencia fue aprobada. Ya te enviamos tus boletos.",
      },
    ]);
    expect(messaging.documents).toHaveLength(1);
    expect(messaging.documents[0]?.document.filename).toBe("sorteo-navidad-boletos.pdf");
    expect(new TextDecoder().decode(messaging.documents[0]?.document.bytes.slice(0, 4))).toBe("%PDF");
  });

  test("does not send a fallback text when the PDF fails", async () => {
    const messaging = new FakeMessagingAdapter();
    messaging.sendDocument = async () => {
      throw new Error("Whapi sendDocument failed with 404");
    };

    await expect(
      deliverApprovedTickets({
        phone: "593999000111",
        raffleName: "Sorteo Navidad",
        tickets: [{ number: "0001", publicId: "aaa" }],
        messaging,
        ticketPdfs: new PdfLibTicketPdfRenderer(),
      }),
    ).rejects.toThrow("No se pudieron enviar los boletos.");

    expect(messaging.sent).toEqual([
      {
        to: "593999000111",
        body: "Tu transferencia fue aprobada. Ya te enviamos tus boletos.",
      },
    ]);
    expect(messaging.documents).toHaveLength(0);
  });
});
