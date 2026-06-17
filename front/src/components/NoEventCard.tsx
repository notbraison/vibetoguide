import { CalendarX } from "lucide-react";

export function NoEventCard() {
  return (
    <div className="mx-auto max-w-xl rounded-[32px] bg-white p-10 text-center shadow-soft">
      <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-forest-soft text-forest">
        <CalendarX className="h-7 w-7" />
      </div>
      <h2 className="font-display text-2xl text-ink">No event open right now</h2>
      <p className="mt-3 text-sm text-muted-ink">
        Our next adventure hasn't been announced yet. Check back soon — or
        follow us to be first in line when tickets drop.
      </p>
    </div>
  );
}
