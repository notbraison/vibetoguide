import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Phone as PhoneIcon,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/Branding";
import { CheckoutForm, CheckoutFormValues } from "@/components/CheckoutForm";
import { StatusPoller } from "@/components/StatusPoller";
import { NoEventCard } from "@/components/NoEventCard";
import {
  ApiError,
  EventConfig,
  TicketType,
  api,
} from "@/lib/api";

type State =
  | { kind: "loading" }
  | { kind: "no-event" }
  | { kind: "idle" }
  | { kind: "processing" }
  | { kind: "polling"; checkoutRequestId: string; payload: CheckoutFormValues & { normalizedPhone: string; amount: number } }
  | { kind: "timeout"; payload: CheckoutFormValues & { normalizedPhone: string; amount: number } }
  | { kind: "error"; message: string };

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 90_000;

export default function Checkout() {
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventConfig | null>(null);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [banner, setBanner] = useState<string | null>(null);

  const pollIntervalRef = useRef<number | null>(null);
  const pollTimeoutRef = useRef<number | null>(null);

  const clearPolling = () => {
    if (pollIntervalRef.current !== null) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (pollTimeoutRef.current !== null) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
  };

  useEffect(() => () => clearPolling(), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ev = await api.getPublicEvent();
        if (cancelled) return;
        setEvent(ev);
        setState(ev?.active ? { kind: "idle" } : { kind: "no-event" });
      } catch (err) {
        if (cancelled) return;
        setState({ kind: "no-event" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const defaultTier: TicketType = (() => {
    if (!event) return "regular";
    const cutoff = new Date(event.earlyBirdCutoff).getTime();
    return Date.now() < cutoff ? "earlyBird" : "regular";
  })();

  const startPolling = (
    checkoutRequestId: string,
    payload: CheckoutFormValues & { normalizedPhone: string; amount: number },
  ) => {
    clearPolling();
    setState({ kind: "polling", checkoutRequestId, payload });

    const poll = async () => {
      try {
        const res = await api.checkStatus(checkoutRequestId);
        if (res.status === "SUCCESS") {
          clearPolling();
          try {
            await api.sendTicket({
              name: payload.name,
              email: payload.email,
              phone: payload.normalizedPhone,
              ticketType: payload.ticketType,
              amount: payload.amount,
              transactionId: res.transactionId || "—",
              checkoutRequestId,
            });
          } catch (_e) {
            // non-blocking
          }
          const ticket = {
            name: payload.name,
            email: payload.email,
            phone: payload.normalizedPhone,
            ticketType: payload.ticketType,
            amount: payload.amount,
            transactionId: res.transactionId || "—",
            checkoutRequestId,
            issuedAt: new Date().toISOString(),
            event,
          };
          try {
            sessionStorage.setItem("v2g_ticket", JSON.stringify(ticket));
          } catch {}
          navigate("/success");
        } else if (res.status === "CANCELLED") {
          clearPolling();
          setState({
            kind: "error",
            message: res.error || "Payment was cancelled. Please try again.",
          });
        }
      } catch (e) {
        // transient — keep polling
      }
    };

    pollIntervalRef.current = window.setInterval(poll, POLL_INTERVAL_MS);
    pollTimeoutRef.current = window.setTimeout(() => {
      clearPolling();
      setState({ kind: "timeout", payload });
    }, POLL_TIMEOUT_MS);

    void poll();
  };

  const startCheckout = async (
    payload: CheckoutFormValues & { normalizedPhone: string; amount: number },
  ) => {
    clearPolling();
    setBanner("Check your phone — enter your M-Pesa PIN to confirm.");
    setState({ kind: "processing" });
    try {
      const res = await api.stkPush({
        name: payload.name,
        email: payload.email,
        phone: payload.normalizedPhone,
        ticketType: payload.ticketType,
      });
      startPolling(res.checkoutRequestId, payload);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Could not reach payment service.";
      setState({ kind: "error", message: msg });
      setBanner(null);
    }
  };

  const retryFromTimeout = () => {
    if (state.kind === "timeout") {
      startCheckout(state.payload);
    }
  };

  const reset = () => {
    clearPolling();
    setBanner(null);
    setState({ kind: "idle" });
  };

  return (
    <div className="min-h-screen bg-page-gradient">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <a
          href="#help"
          className="hidden text-xs font-semibold uppercase tracking-[0.16em] text-muted-ink hover:text-forest sm:inline"
        >
          Need help?
        </a>
      </header>

      {banner && state.kind !== "idle" && state.kind !== "no-event" && state.kind !== "loading" && (
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="slide-down flex items-center gap-3 rounded-2xl border border-success-border bg-success-bg px-4 py-3 text-sm text-forest-deep">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{banner}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-6 sm:px-8">
        {state.kind === "loading" && (
          <div className="grid place-items-center py-24 text-sm text-subtle-ink">
            Loading event…
          </div>
        )}

        {state.kind === "no-event" && <NoEventCard />}

        {event && state.kind !== "loading" && state.kind !== "no-event" && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="rounded-[32px] bg-white p-6 shadow-soft sm:p-10">
              <div className="mb-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Reserve your spot
                </p>
                <h1 className="mt-2 font-display text-3xl text-ink sm:text-4xl">
                  {event.name}
                </h1>
                <p className="mt-2 text-sm text-muted-ink">
                  Pay securely with M-Pesa. Your digital ticket lands in your
                  inbox the moment payment confirms.
                </p>
              </div>

              {(state.kind === "idle" || state.kind === "processing") && (
                <CheckoutForm
                  event={event}
                  defaultTier={defaultTier}
                  submitting={state.kind === "processing"}
                  onSubmit={startCheckout}
                />
              )}

              {state.kind === "polling" && (
                <StatusPoller onRetry={() => startCheckout(state.payload)} />
              )}

              {state.kind === "timeout" && (
                <ErrorPanel
                  icon={<Clock className="h-6 w-6" />}
                  title="That took longer than expected"
                  message="We didn't get a confirmation from M-Pesa within 90 seconds. You can resend the STK push or try a different number."
                  primaryLabel="Resend STK push"
                  onPrimary={retryFromTimeout}
                  onSecondary={reset}
                />
              )}

              {state.kind === "error" && (
                <ErrorPanel
                  icon={<AlertTriangle className="h-6 w-6" />}
                  title="Payment didn't go through"
                  message={state.message}
                  primaryLabel="Try again"
                  onPrimary={reset}
                />
              )}
            </section>

            <aside id="help" className="space-y-6">
              <div className="rounded-[32px] bg-forest p-8 text-cream shadow-lift">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Event details
                </p>
                <h2 className="mt-2 font-display text-2xl text-cream">
                  {event.destination}
                </h2>
                <div className="mt-6 space-y-4 text-sm">
                  <Detail icon={<Clock className="h-4 w-4" />} label="When">
                    {formatLongDate(event.date)} · {event.time}
                  </Detail>
                  <Detail icon={<MapPin className="h-4 w-4" />} label="Meetup">
                    {event.meetupLocation}
                  </Detail>
                  <Detail icon={<PhoneIcon className="h-4 w-4" />} label="Trip lead">
                    {event.contactPhone}
                  </Detail>
                </div>
              </div>

              <div className="rounded-[32px] bg-white p-6 shadow-soft">
                <h3 className="font-display text-lg text-ink">What to expect</h3>
                <ul className="mt-4 space-y-3 text-sm text-muted-ink">
                  <li className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                    Instant STK prompt on your phone after submitting
                  </li>
                  <li className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                    Digital ticket emailed within seconds of confirmation
                  </li>
                  <li className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                    Show your ticket at the meetup point — that's it
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

function Detail({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream/10 text-gold">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-[0.16em] text-gold">
          {label}
        </div>
        <div className="mt-0.5 text-sm text-cream">{children}</div>
      </div>
    </div>
  );
}

function ErrorPanel({
  icon,
  title,
  message,
  primaryLabel,
  onPrimary,
  onSecondary,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
  primaryLabel: string;
  onPrimary: () => void;
  onSecondary?: () => void;
}) {
  return (
    <div className="rounded-[28px] border border-warning-border bg-warning-bg p-8 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white text-[#8a6d1a]">
        {icon}
      </div>
      <h2 className="mt-4 font-display text-2xl text-ink">{title}</h2>
      <p className="mt-2 text-sm text-muted-ink">{message}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onPrimary}
          className="rounded-full bg-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream hover:bg-forest-deep"
        >
          {primaryLabel}
        </button>
        {onSecondary && (
          <button
            type="button"
            onClick={onSecondary}
            className="rounded-full border-2 border-forest/20 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest hover:bg-forest-soft"
          >
            Start over
          </button>
        )}
      </div>
    </div>
  );
}

function formatLongDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  } catch {
    return iso;
  }
}
