import { Link } from "react-router-dom";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2 group ${className}`}
    >
      <span className="grid h-9 w-9 place-items-center rounded-2xl bg-forest text-cream font-display text-lg shadow-soft">
        v2
      </span>
      <span className="flex flex-col leading-tight">
        <span className="font-display text-lg text-ink">Vibe2Guide</span>
        <span className="text-[10px] uppercase tracking-[0.18em] text-gold">
          Curated journeys
        </span>
      </span>
    </Link>
  );
}
