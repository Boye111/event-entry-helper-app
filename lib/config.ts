import "server-only";
import { sql } from "./db";

/** App-wide settings the super admin changes at /admin (one row in app_config). */
export type AppConfig = {
  open_signup: boolean;
  /** Events one organiser may own (default for accounts without their own limit). */
  max_events: number;
  /** Guests (invites) per event. */
  max_guests_per_event: number;
};

const DEFAULTS: AppConfig = { open_signup: true, max_events: 5, max_guests_per_event: 1000 };

export async function getAppConfig(): Promise<AppConfig> {
  const rows = await sql<AppConfig[]>`SELECT open_signup, max_events, max_guests_per_event FROM app_config WHERE id = 1`;
  return rows[0] ?? DEFAULTS;
}

export async function setAppConfig(c: AppConfig): Promise<void> {
  await sql`
    INSERT INTO app_config (id, open_signup, max_events, max_guests_per_event, updated_at)
    VALUES (1, ${c.open_signup}, ${c.max_events}, ${c.max_guests_per_event}, now())
    ON CONFLICT (id) DO UPDATE SET open_signup = EXCLUDED.open_signup, max_events = EXCLUDED.max_events,
      max_guests_per_event = EXCLUDED.max_guests_per_event, updated_at = now()`;
}

export type Limits = { maxEvents: number; maxGuestsPerEvent: number; events: number };

/** This account's limits (its own, or the app default) and how many events it owns now. */
export async function limitsFor(organiserId: number): Promise<Limits> {
  const [r] = await sql<{ max_events: number; max_guests: number; events: number }[]>`
    SELECT coalesce(o.max_events, c.max_events) AS max_events,
           coalesce(o.max_guests_per_event, c.max_guests_per_event) AS max_guests,
           (SELECT count(*)::int FROM events e WHERE e.organiser_id = o.id) AS events
    FROM organisers o CROSS JOIN app_config c
    WHERE o.id = ${organiserId} AND c.id = 1`;
  return r
    ? { maxEvents: r.max_events, maxGuestsPerEvent: r.max_guests, events: r.events }
    : { maxEvents: DEFAULTS.max_events, maxGuestsPerEvent: DEFAULTS.max_guests_per_event, events: 0 };
}

/**
 * How many more guests this event may take: the OWNER's limit applies (helpers add to the owner's event).
 * Events without an owner (old data) are not limited. Returns Infinity when there is no limit.
 */
export async function guestRoomLeft(eventId: number): Promise<{ left: number; max: number }> {
  const [r] = await sql<{ max: number | null; guests: number }[]>`
    SELECT CASE WHEN e.organiser_id IS NULL THEN NULL
                ELSE coalesce(o.max_guests_per_event, c.max_guests_per_event) END AS max,
           (SELECT count(*)::int FROM guests g WHERE g.event_id = e.id) AS guests
    FROM events e LEFT JOIN organisers o ON o.id = e.organiser_id CROSS JOIN app_config c
    WHERE e.id = ${eventId} AND c.id = 1`;
  if (!r || r.max === null) return { left: Infinity, max: Infinity };
  return { left: Math.max(0, r.max - r.guests), max: r.max };
}
