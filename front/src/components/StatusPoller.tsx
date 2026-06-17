import { useEffect, useState } from "react";
import { Phone, RotateCw } from "lucide-react";

interface Props {
  totalSeconds?: number;
  onRetry: () => void;
  retrying?: boolean;
}

export function StatusPoller({ totalSeconds = 90, onRetry, retrying }: Props) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    setElapsed(0);
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const remaining = Math.max(0, totalSeconds - elapsed);
  const pct = Math.min(100, (elapsed / totalSeconds) * 100);

  return (
    <div className="rounded-[32px] bg-white p-10 text-center shadow-soft">
      <div className="relative mx-auto h-28 w-28">
        <span className="absolute inset-0 rounded-full bg-forest-soft pulse-ring" />
        <span className="absolute inset-0 rounded-full bg-forest-soft pulse-ring" style={{ animationDelay: "0.6s" }} />
        <span className="relative grid h-28 w-28 place-items-center rounded-full bg-forest text-cream shadow-lift">
          <Phone className="h-10 w-10" />
        </span>
      </div>

      <h2 className="mt-8 font-display text-2xl text-ink">Check your phone</h2>
      <p className="mt-2 text-sm text-muted-ink">
        Enter your M-Pesa PIN on the STK prompt to complete payment.
      </p>

      <div className="mt-8">
        <div className="h-2 w-full overflow-hidden rounded-full bg-forest-soft">
          <div
            className="h-full rounded-full bg-forest transition-all duration-1000 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-subtle-ink">
          <span>Waiting for confirmation</span>
          <span>{remaining}s left</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="mt-8 inline-flex items-center gap-2 rounded-full border-2 border-forest/20 bg-cream px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest transition-all hover:border-forest hover:bg-forest-soft disabled:opacity-60"
      >
        <RotateCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
        Resend STK push
      </button>
    </div>
  );
}
