import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Logo } from "@/components/Branding";
import { SuccessTicket, TicketData } from "@/components/SuccessTicket";

export default function Success() {
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketData | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("v2g_ticket");
      if (!raw) {
        navigate("/", { replace: true });
        return;
      }
      setTicket(JSON.parse(raw));
    } catch {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  if (!ticket) return null;

  return (
    <div className="min-h-screen bg-page-gradient">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link
          to="/"
          className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-ink hover:text-forest"
        >
          Book another
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-20 pt-6 sm:px-8">
        <div className="text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-success-bg">
            <svg viewBox="0 0 52 52" className="h-12 w-12">
              <circle
                cx="26"
                cy="26"
                r="24"
                fill="none"
                stroke="#1a5c2e"
                strokeWidth="2"
                strokeDasharray="160"
                strokeDashoffset="160"
                className="draw-check"
              />
              <path
                d="M14 27 L23 36 L39 18"
                fill="none"
                stroke="#1a5c2e"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="50"
                strokeDashoffset="50"
                className="draw-check"
                style={{ animationDelay: "0.5s" }}
              />
            </svg>
          </div>
          <h1 className="mt-6 font-display text-3xl text-ink sm:text-4xl">
            You're going!
          </h1>
          <p className="mt-2 text-sm text-muted-ink">
            Payment confirmed. We've emailed a copy of your ticket to{" "}
            <span className="font-semibold text-ink">{ticket.email}</span>.
          </p>
        </div>

        <div className="mt-10">
          <SuccessTicket ticket={ticket} />
        </div>
      </main>
    </div>
  );
}
