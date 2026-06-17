import { Download, Share2 } from "lucide-react";
import jsPDF from "jspdf";
import { maskPhone } from "@/lib/utils";

export interface TicketData {
  name: string;
  email: string;
  phone: string;
  ticketType: "earlyBird" | "regular";
  amount: number;
  transactionId: string;
  checkoutRequestId: string;
  issuedAt: string;
  event?: {
    name: string;
    date: string;
    time: string;
    meetupLocation: string;
    destination: string;
  } | null;
}

export function SuccessTicket({ ticket }: { ticket: TicketData }) {
  const tierLabel = ticket.ticketType === "earlyBird" ? "Early Bird" : "Regular";
  const issued = new Date(ticket.issuedAt);

  const downloadPdf = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const w = doc.internal.pageSize.getWidth();

    // Header band
    doc.setFillColor(26, 92, 46);
    doc.rect(0, 0, w, 130, "F");
    doc.setTextColor(201, 168, 76);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("VIBE2GUIDE", 40, 50);
    doc.setTextColor(249, 247, 244);
    doc.setFontSize(22);
    doc.text(ticket.event?.name || "Event Ticket", 40, 80);
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(`${ticket.event?.destination || ""}`, 40, 100);

    // Body
    let y = 170;
    const row = (label: string, value: string) => {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(75, 85, 99);
      doc.setFontSize(9);
      doc.text(label.toUpperCase(), 40, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(17, 17, 17);
      doc.setFontSize(12);
      doc.text(value, 40, y + 16);
      y += 42;
    };

    doc.setFont("helvetica", "bold");
    doc.setTextColor(26, 92, 46);
    doc.setFontSize(14);
    doc.text("Attendee", 40, y);
    y += 24;
    row("Name", ticket.name);
    row("Email", ticket.email);
    row("Phone", maskPhone(ticket.phone));

    doc.setDrawColor(216, 234, 215);
    doc.line(40, y, w - 40, y);
    y += 24;

    doc.setFont("helvetica", "bold");
    doc.setTextColor(26, 92, 46);
    doc.setFontSize(14);
    doc.text("Ticket", 40, y);
    y += 24;
    row("Ticket type", tierLabel);
    row("Amount paid", `KSh ${ticket.amount.toLocaleString()}`);
    row("Transaction ID", ticket.transactionId);
    if (ticket.event) {
      row("Date & time", `${formatLong(ticket.event.date)} · ${ticket.event.time}`);
      row("Meetup", ticket.event.meetupLocation);
    }

    y += 10;
    doc.setTextColor(107, 114, 128);
    doc.setFontSize(9);
    doc.text(
      "Present this ticket at the meetup point. Non-transferable. Issued by Vibe2Guide.",
      40,
      y,
      { maxWidth: w - 80 },
    );

    doc.save(`vibe2guide-ticket-${ticket.transactionId}.pdf`);
  };

  const share = async () => {
    const text = `🎟️ I just got my ticket for ${ticket.event?.name || "the Vibe2Guide trip"}!\n📍 ${ticket.event?.destination || ""}\n🗓️ ${ticket.event ? formatLong(ticket.event.date) : ""} ${ticket.event?.time || ""}\nGet yours: ${window.location.origin}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Vibe2Guide Ticket", text });
        return;
      } catch {
        // fall through
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      const { toast } = await import("sonner");
      toast.success("Copied to clipboard");
    } catch {}
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="relative overflow-hidden rounded-[32px] border-2 border-forest bg-white shadow-lift">
        {/* Top band */}
        <div className="bg-forest px-8 py-6 text-cream">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
              Vibe2Guide
            </span>
            <span className="rounded-full bg-cream/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              {tierLabel}
            </span>
          </div>
          <h2 className="mt-3 font-display text-2xl">
            {ticket.event?.name || "Confirmed Ticket"}
          </h2>
          <p className="mt-1 text-sm text-cream/80">
            {ticket.event?.destination}
          </p>
        </div>

        {/* Dashed perforation */}
        <div className="relative h-6 bg-white">
          <div className="absolute left-0 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cream" />
          <div className="absolute right-0 top-1/2 h-6 w-6 translate-x-1/2 -translate-y-1/2 rounded-full bg-cream" />
          <div className="absolute left-8 right-8 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-forest/30" />
        </div>

        {/* Body */}
        <div className="px-8 pb-8 pt-2">
          <Row label="Name" value={ticket.name} />
          <Row label="Phone" value={maskPhone(ticket.phone)} />
          <Row label="Amount paid" value={`KSh ${ticket.amount.toLocaleString()}`} />
          <Row label="Transaction ID" value={ticket.transactionId} mono />
          {ticket.event && (
            <>
              <Row
                label="Date"
                value={`${formatLong(ticket.event.date)} · ${ticket.event.time}`}
              />
              <Row label="Meetup" value={ticket.event.meetupLocation} />
            </>
          )}
          <p className="mt-6 text-[11px] text-subtle-ink">
            Issued {issued.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={downloadPdf}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream shadow-soft hover:bg-forest-deep"
        >
          <Download className="h-4 w-4" /> Download PDF
        </button>
        <button
          type="button"
          onClick={share}
          className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-forest/20 bg-white px-6 py-3 text-sm font-semibold text-forest hover:border-forest hover:bg-forest-soft"
        >
          <Share2 className="h-4 w-4" /> Share
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-cream py-3 last:border-b-0">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle-ink">
        {label}
      </span>
      <span className={`text-sm text-ink ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}

function formatLong(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  } catch {
    return iso;
  }
}
