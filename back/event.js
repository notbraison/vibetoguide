import { stmts } from "./db.js";

// ── Event configuration ───────────────────────────────────────────────────────

const DEFAULT_EVENT = {
  name: "Vibe2Guide Getaway",
  destination: "Naivasha",
  date: "2026-07-20",
  time: "08:00",
  meetupLocation: "Nairobi CBD",
  contactPhone: "0712345678",
  earlyBirdPrice: 1500,
  earlyBirdCutoff: "2026-07-01",
  regularPrice: 2000,
  active: true,
};

// Cache in-memory for fast reads
let cachedEvent = null;

async function loadEventFromDb() {
  try {
    const row = await stmts.getEvent();
    if (row) {
      cachedEvent = {
        name: row.name,
        destination: row.destination,
        date: row.date,
        time: row.time,
        meetupLocation: row.meetup_location,
        meetupPoint: row.meetup_point || row.meetup_location,
        contactPhone: row.contact_phone,
        earlyBirdPrice: row.early_bird_price,
        earlyBirdCutoff: row.early_bird_cutoff,
        regularPrice: row.regular_price,
        active: row.active === 1,
      };
      return structuredClone(cachedEvent);
    }
  } catch (err) {
    console.warn("[event] Failed to load event from db:", err.message);
  }
  // Fallback to defaults
  cachedEvent = structuredClone(DEFAULT_EVENT);
  try {
    await stmts.insertEvent(cachedEvent);
  } catch (err) {
    console.warn("[event] Failed to seed default event in db:", err.message);
  }
  return structuredClone(cachedEvent);
}

async function saveEventToDb(event) {
  try {
    if (event.meetupLocation && !event.meetupPoint) {
      event.meetupPoint = event.meetupLocation;
    } else if (event.meetupPoint && !event.meetupLocation) {
      event.meetupLocation = event.meetupPoint;
    }

    const row = await stmts.getEvent();
    if (row) {
      await stmts.updateEvent(event);
    } else {
      await stmts.insertEvent(event);
    }
  } catch (err) {
    console.warn("[event] Failed to save event to db:", err.message);
  }
}

// Initialize cache at module load
await loadEventFromDb();

export function getEvent() {
  if (!cachedEvent) cachedEvent = structuredClone(DEFAULT_EVENT);
  
  // Extract earlyBird/regular prices if tiers array was set in db config (e.g. from reset)
  if (cachedEvent.tiers) {
    const early = cachedEvent.tiers.find(t => t.id === "early" || t.id === "earlyBird");
    if (early) cachedEvent.earlyBirdPrice = early.price;
    const regular = cachedEvent.tiers.find(t => t.id === "regular");
    if (regular) cachedEvent.regularPrice = regular.price;
  }

  // Always reconstruct tiers array to keep tests and components happy
  cachedEvent.tiers = [
    { id: "earlyBird", label: "Early Bird", price: cachedEvent.earlyBirdPrice ?? 0 },
    { id: "regular", label: "Regular", price: cachedEvent.regularPrice ?? 0 },
  ];

  return structuredClone(cachedEvent);
}

export async function updateEvent(fields) {
  if (!cachedEvent) await loadEventFromDb();

  // If tiers are explicitly provided (e.g. from tests), extract prices
  if (fields && fields.tiers) {
    const early = fields.tiers.find(t => t.id === "early" || t.id === "earlyBird");
    if (early) fields.earlyBirdPrice = early.price;
    const regular = fields.tiers.find(t => t.id === "regular");
    if (regular) fields.regularPrice = regular.price;
  }

  Object.assign(cachedEvent, fields);

  if (fields.meetupLocation) {
    cachedEvent.meetupPoint = fields.meetupLocation;
  } else if (fields.meetupPoint) {
    cachedEvent.meetupLocation = fields.meetupPoint;
  }

  // Sync tiers array
  cachedEvent.tiers = [
    { id: "earlyBird", label: "Early Bird", price: cachedEvent.earlyBirdPrice ?? 0 },
    { id: "regular", label: "Regular", price: cachedEvent.regularPrice ?? 0 },
  ];

  await saveEventToDb(cachedEvent);
}

export async function resetEvent() {
  cachedEvent = structuredClone(DEFAULT_EVENT);
  try {
    await stmts.deleteEvent();
    await stmts.insertEvent(cachedEvent);
  } catch (err) {
    console.warn("[event] Failed to reset event in db:", err.message);
  }
}

/**
 * Find a pricing tier by its id (e.g. "regular", "earlyBird", "early").
 * Returns the tier object or null if not found.
 */
export function getActiveTier(ticketType) {
  const event = getEvent();
  const normalized = ticketType?.toLowerCase();
  if (normalized === "early" || normalized === "earlybird") {
    return { id: "earlyBird", label: "Early Bird", price: event.earlyBirdPrice ?? 0 };
  }
  if (normalized === "regular") {
    return { id: "regular", label: "Regular", price: event.regularPrice ?? 0 };
  }
  return (
    event.tiers.find(
      (t) => t.id.toLowerCase() === normalized
    ) ?? null
  );
}