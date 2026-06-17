import { useEffect, useState } from "react";
import { Loader2, User, Mail, Phone } from "lucide-react";
import { EventConfig, TicketType } from "@/lib/api";
import { normalizeKenyanPhone } from "@/lib/utils";

export interface CheckoutFormValues {
  name: string;
  email: string;
  phone: string;
  ticketType: TicketType;
}

interface Props {
  event: EventConfig;
  defaultTier: TicketType;
  submitting: boolean;
  onSubmit: (values: CheckoutFormValues & { normalizedPhone: string; amount: number }) => void;
}

const STORAGE_KEY = "v2g_checkout_form_v1";

export function CheckoutForm({ event, defaultTier, submitting, onSubmit }: Props) {
  const [values, setValues] = useState<CheckoutFormValues>(() => {
    if (typeof window === "undefined") {
      return { name: "", email: "", phone: "", ticketType: defaultTier };
    }
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          name: parsed.name || "",
          email: parsed.email || "",
          phone: parsed.phone || "",
          ticketType: parsed.ticketType || defaultTier,
        };
      }
    } catch {}
    return { name: "", email: "", phone: "", ticketType: defaultTier };
  });

  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutFormValues, string>>>({});

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(values));
    } catch {}
  }, [values]);

  const update = <K extends keyof CheckoutFormValues>(k: K, v: CheckoutFormValues[K]) => {
    setValues((s) => ({ ...s, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!values.name.trim() || values.name.trim().length < 2) next.name = "Tell us your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) next.email = "Enter a valid email";
    if (!normalizeKenyanPhone(values.phone)) next.phone = "Use 07xx / 01xx or 2547xx format";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    const normalized = normalizeKenyanPhone(values.phone)!;
    const amount =
      values.ticketType === "earlyBird" ? event.earlyBirdPrice : event.regularPrice;
    onSubmit({ ...values, normalizedPhone: normalized, amount });
  };

  const phoneBlur = () => {
    if (!values.phone) return;
    if (!normalizeKenyanPhone(values.phone)) {
      setErrors((e) => ({ ...e, phone: "Use 07xx / 01xx or 2547xx format" }));
    }
  };

  const tiers: { id: TicketType; label: string; price: number; note: string }[] = [
    { id: "earlyBird", label: "Early Bird", price: event.earlyBirdPrice, note: `Until ${formatDate(event.earlyBirdCutoff)}` },
    { id: "regular", label: "Regular", price: event.regularPrice, note: "Standard ticket" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-subtle-ink">
          Ticket tier
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {tiers.map((t) => {
            const active = values.ticketType === t.id;
            return (
              <button
                type="button"
                key={t.id}
                onClick={() => update("ticketType", t.id)}
                className={`rounded-[24px] border-2 px-4 py-4 text-left transition-all ${
                  active
                    ? "border-forest bg-forest-soft shadow-soft"
                    : "border-transparent bg-cream hover:border-forest/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">{t.label}</span>
                  {active && (
                    <span className="rounded-full bg-forest px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
                      Selected
                    </span>
                  )}
                </div>
                <div className="mt-3 font-display text-2xl text-forest">
                  KSh {t.price.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-subtle-ink">{t.note}</div>
              </button>
            );
          })}
        </div>
      </div>

      <Field
        icon={<User className="h-4 w-4" />}
        label="Full name"
        error={errors.name}
      >
        <input
          type="text"
          value={values.name}
          onChange={(e) => update("name", e.target.value)}
          className="w-full bg-transparent text-sm text-ink placeholder:text-subtle-ink focus:outline-none"
          placeholder="Jane Wanjiku"
          autoComplete="name"
        />
      </Field>

      <Field
        icon={<Mail className="h-4 w-4" />}
        label="Email"
        error={errors.email}
      >
        <input
          type="email"
          value={values.email}
          onChange={(e) => update("email", e.target.value)}
          className="w-full bg-transparent text-sm text-ink placeholder:text-subtle-ink focus:outline-none"
          placeholder="jane@example.com"
          autoComplete="email"
          inputMode="email"
        />
      </Field>

      <Field
        icon={<Phone className="h-4 w-4" />}
        label="M-Pesa number"
        error={errors.phone}
        help="We'll send the STK push here"
      >
        <input
          type="tel"
          value={values.phone}
          onChange={(e) => update("phone", e.target.value)}
          onBlur={phoneBlur}
          className="w-full bg-transparent text-sm text-ink placeholder:text-subtle-ink focus:outline-none"
          placeholder="0712 345 678"
          autoComplete="tel"
          inputMode="tel"
        />
      </Field>

      <button
        type="button"
        disabled={submitting}
        onClick={submit}
        className="group relative flex w-full items-center justify-center gap-2 rounded-[20px] bg-forest px-6 py-4 text-sm font-semibold text-cream shadow-lift transition-all hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-70"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Initiating M-Pesa…
          </>
        ) : (
          <>
            Pay KSh{" "}
            {(
              values.ticketType === "earlyBird"
                ? event.earlyBirdPrice
                : event.regularPrice
            ).toLocaleString()}{" "}
            with M-Pesa
          </>
        )}
      </button>

      <p className="text-center text-[11px] text-subtle-ink">
        Secure checkout · You'll get an STK prompt on your phone
      </p>
    </div>
  );
}

function Field({
  icon,
  label,
  error,
  help,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  error?: string;
  help?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-subtle-ink">
        {label}
      </label>
      <div
        className={`mt-2 flex items-center gap-3 rounded-[20px] border-2 bg-white px-4 py-3.5 transition-colors ${
          error
            ? "border-error-border"
            : "border-transparent focus-within:border-forest"
        }`}
      >
        <span className="text-subtle-ink">{icon}</span>
        {children}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-[#a23a3a]">{error}</p>
      ) : help ? (
        <p className="mt-1.5 text-xs text-subtle-ink">{help}</p>
      ) : null}
    </div>
  );
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}
