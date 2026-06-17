import { useEffect, useState } from "react";
import { Save, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ApiError, EventConfig, api } from "@/lib/api";

function toDateInput(iso: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

function formatHuman(iso: string): string {
  if (!iso) return "—";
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

export function EventManager() {
  const [event, setEvent] = useState<EventConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const ev = await api.getEvent();
      setEvent(ev);
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Could not load event";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading || !event) {
    return <div className="text-sm text-subtle-ink">Loading event…</div>;
  }

  const update = <K extends keyof EventConfig>(k: K, v: EventConfig[K]) => {
    setEvent({ ...event, [k]: v });
  };

  const save = async () => {
    setSaving(true);
    try {
      const next = await api.updateEvent(event);
      setEvent(next);
      toast.success("Event saved");
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Could not save";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-ink">Event configuration</h2>
          <p className="text-sm text-muted-ink">
            Updates apply instantly to the public checkout.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-cream px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em]">
          <input
            type="checkbox"
            checked={event.active}
            onChange={(e) => update("active", e.target.checked)}
          />
          <span className={event.active ? "text-forest" : "text-subtle-ink"}>
            {event.active ? "Live" : "Inactive"}
          </span>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Event name" value={event.name} onChange={(v) => update("name", v)} />
        <Input label="Destination" value={event.destination} onChange={(v) => update("destination", v)} />
        <Input
          label="Date"
          type="date"
          value={toDateInput(event.date)}
          help={formatHuman(event.date)}
          onChange={(v) => update("date", v)}
        />
        <Input label="Time" value={event.time} onChange={(v) => update("time", v)} />
        <Input label="Meetup location" value={event.meetupLocation} onChange={(v) => update("meetupLocation", v)} />
        <Input label="Contact phone" value={event.contactPhone} onChange={(v) => update("contactPhone", v)} />
        <Input
          label="Early bird price (KSh)"
          type="number"
          value={String(event.earlyBirdPrice)}
          onChange={(v) => update("earlyBirdPrice", Number(v))}
        />
        <Input
          label="Early bird cutoff"
          type="date"
          value={toDateInput(event.earlyBirdCutoff)}
          help={formatHuman(event.earlyBirdCutoff)}
          onChange={(v) => update("earlyBirdCutoff", v)}
        />
        <Input
          label="Regular price (KSh)"
          type="number"
          value={String(event.regularPrice)}
          onChange={(v) => update("regularPrice", Number(v))}
        />
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream hover:bg-forest-deep disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-full border-2 border-forest/20 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest hover:bg-forest-soft"
        >
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
      </div>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  help,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  help?: string;
}) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle-ink">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-2xl border-2 border-transparent bg-cream px-4 py-3 text-sm text-ink focus:border-forest focus:bg-white focus:outline-none"
      />
      {help && <span className="mt-1 block text-[11px] text-subtle-ink">{help}</span>}
    </label>
  );
}
