import "server-only";
import { sql } from "./db";
import { newGuestCode } from "./codes";
import type { CheckinResult, Entry, EntryRow, Guest, Stats } from "./types";

const COLS = sql`id, event_id, code, name, phone, email, seats, seats_in, side, table_no, checked_in_at, checked_in_by,
  created_at, rsvp_status, rsvp_count, rsvp_note, rsvp_at, invite_emailed_at, invite_shared_at`;

/**
 * The ONLY way a guest gets checked in. One atomic conditional UPDATE (plus the matching `checkins` row, in the
 * same statement), so it stays correct when several gates scan the same code at once. Only admits guests of `eventId`.
 *
 * An invite for several people can be used in parts. `people`:
 *  - not given (a fresh scan): admits at once only when exactly ONE seat is left (every 1-seat invite);
 *    with more left it writes nothing and answers "choose", so the usher says how many are entering now.
 *  - given: admits that many, only if that many seats are still free; otherwise "choose" again (fewer left now)
 *    or "already_used" (none left).
 */
export async function checkIn(
  code: string,
  usher: { name: string; id: number | null },
  eventId: number,
  people?: number,
): Promise<CheckinResult> {
  const n = people ?? 1;
  const onlyIfLast = people === undefined;
  const rows = await sql<(Guest & { entry_at: string })[]>`
    WITH g AS (
      UPDATE guests
      SET seats_in = seats_in + ${n},
          checked_in_at = coalesce(checked_in_at, now()),
          checked_in_by = coalesce(checked_in_by, ${usher.name}),
          checked_in_usher_id = CASE WHEN checked_in_at IS NULL THEN ${usher.id}::int ELSE checked_in_usher_id END
      WHERE code = ${code} AND event_id = ${eventId} AND seats_in + ${n} <= seats
        AND (NOT ${onlyIfLast}::boolean OR seats - seats_in = 1)
      RETURNING ${COLS}
    ), c AS (
      INSERT INTO checkins (event_id, guest_id, people, usher_id, usher_name)
      SELECT event_id, id, ${n}, ${usher.id}::int, ${usher.name} FROM g
      RETURNING at
    )
    SELECT g.*, c.at AS entry_at FROM g, c`;
  if (rows.length === 1) {
    const { entry_at, ...g } = rows[0];
    return { status: "admitted", guest: g, people: n, checkedInAt: entry_at, checkedInBy: usher.name, entries: await entriesOf(g.id) };
  }
  const existing = await getGuestByCode(code);
  if (!existing) return { status: "invalid" };
  // Don't reveal anything about another event's guest.
  if (existing.event_id !== eventId) return { status: "wrong_event" };
  const entries = await entriesOf(existing.id);
  const remaining = existing.seats - existing.seats_in;
  if (remaining > 0) return { status: "choose", guest: existing, remaining, entries, changed: people !== undefined };
  return {
    status: "already_used",
    guest: existing,
    checkedInAt: entries[0]?.at ?? existing.checked_in_at!,
    checkedInBy: entries[0]?.by ?? existing.checked_in_by ?? "unknown",
    entries,
  };
}

/** Every admit on one invite, newest first. */
export async function entriesOf(guestId: number): Promise<Entry[]> {
  return sql<Entry[]>`SELECT people, at, usher_name AS by FROM checkins WHERE guest_id = ${guestId} ORDER BY at DESC, id DESC`;
}

/** Recent admits at one event, newest first (the scanner's read-only "Let in" tab). */
export async function recentEntries(eventId: number, q: string, limit = 100): Promise<EntryRow[]> {
  const term = q ? `%${q.replace(/[%_\\]/g, (c) => "\\" + c)}%` : null;
  return sql<EntryRow[]>`
    SELECT c.id, c.people, c.at, c.usher_name AS by, g.name AS guest_name, g.seats, g.seats_in, g.table_no, g.side
    FROM checkins c JOIN guests g ON g.id = c.guest_id
    WHERE c.event_id = ${eventId} AND (${term}::text IS NULL OR g.name ILIKE ${term} OR c.usher_name ILIKE ${term})
    ORDER BY c.at DESC, c.id DESC
    LIMIT ${limit}`;
}

/**
 * A guest's answer from their invite page. NEVER checks anyone in. Only while the event takes RSVPs and the
 * guest hasn't arrived yet; the number coming is capped at the seats on the invite. Null = not allowed.
 */
export async function setRsvp(
  code: string,
  answer: { status: "yes" | "no"; count: number; note: string | null },
): Promise<Guest | null> {
  const count = answer.status === "no" ? 0 : Math.max(1, answer.count);
  const rows = await sql<Guest[]>`
    UPDATE guests g SET rsvp_status = ${answer.status}, rsvp_count = LEAST(${count}::int, g.seats),
      rsvp_note = ${answer.note}, rsvp_at = now()
    FROM events e
    WHERE g.code = ${code} AND e.id = g.event_id AND e.rsvp_enabled AND g.checked_in_at IS NULL
    RETURNING g.id`;
  return rows.length ? getGuestByCode(code) : null;
}

export async function getGuestByCode(code: string): Promise<Guest | null> {
  const rows = await sql<Guest[]>`SELECT ${COLS} FROM guests WHERE code = ${code}`;
  return rows[0] ?? null;
}

export async function listGuests(eventId: number): Promise<Guest[]> {
  return sql<Guest[]>`SELECT ${COLS} FROM guests WHERE event_id = ${eventId} ORDER BY lower(name)`;
}

export async function searchGuests(eventId: number, q: string, limit = 20): Promise<Guest[]> {
  const term = `%${q.replace(/[%_\\]/g, (c) => "\\" + c)}%`;
  const digits = q.replace(/\D/g, "");
  const phoneTerm = digits.length >= 4 ? `%${digits}%` : null;
  return sql<Guest[]>`
    SELECT ${COLS} FROM guests
    WHERE event_id = ${eventId} AND (
      name ILIKE ${term}
      OR (${phoneTerm}::text IS NOT NULL AND regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') LIKE ${phoneTerm})
    )
    ORDER BY lower(name)
    LIMIT ${limit}`;
}

export type GuestInput = {
  name: string;
  phone: string | null;
  email: string | null;
  seats: number;
  side: string | null;
  table_no: string | null;
};

export async function createGuest(eventId: number, g: GuestInput): Promise<Guest> {
  const [row] = await sql<Guest[]>`
    INSERT INTO guests (event_id, code, name, phone, email, seats, side, table_no)
    VALUES (${eventId}, ${newGuestCode()}, ${g.name}, ${g.phone}, ${g.email}, ${g.seats}, ${g.side}, ${g.table_no})
    RETURNING ${COLS}`;
  return row;
}

export async function createGuests(eventId: number, list: GuestInput[]): Promise<number> {
  if (list.length === 0) return 0;
  const rows = list.map((g) => ({ event_id: eventId, code: newGuestCode(), ...g }));
  await sql.begin(async (tx) => {
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i + 500);
      await tx`INSERT INTO guests ${tx(chunk, "event_id", "code", "name", "phone", "email", "seats", "side", "table_no")}`;
    }
  });
  return rows.length;
}

/** Null = no such guest. "too_few_seats" = more people already came in on this invite than the new seats. */
export async function updateGuest(id: number, g: GuestInput): Promise<Guest | "too_few_seats" | null> {
  const rows = await sql<Guest[]>`
    UPDATE guests SET name = ${g.name}, phone = ${g.phone}, email = ${g.email}, seats = ${g.seats},
      side = ${g.side}, table_no = ${g.table_no}
    WHERE id = ${id} AND seats_in <= ${g.seats}
    RETURNING ${COLS}`;
  if (rows[0]) return rows[0];
  const [exists] = await sql`SELECT 1 FROM guests WHERE id = ${id}`;
  return exists ? "too_few_seats" : null;
}

/** Returns the deleted guest's name, or null if there was no such guest. */
export async function deleteGuest(id: number): Promise<string | null> {
  const rows = await sql<{ name: string }[]>`DELETE FROM guests WHERE id = ${id} RETURNING name`;
  return rows[0]?.name ?? null;
}

/**
 * Deletes several guests of ONE event (ids from other events are ignored), or all of them when `ids` is null.
 * Returns how many were deleted.
 */
export async function deleteGuests(eventId: number, ids: number[] | null): Promise<number> {
  const rows = ids
    ? await sql`DELETE FROM guests WHERE event_id = ${eventId} AND id = ANY(${ids}::int[]) RETURNING id`
    : await sql`DELETE FROM guests WHERE event_id = ${eventId} RETURNING id`;
  return rows.length;
}

/** Clears every admit on this invite (all its people count as not arrived again). */
export async function undoCheckIn(id: number): Promise<Guest | null> {
  return sql.begin(async (tx) => {
    const rows = await tx<Guest[]>`
      UPDATE guests SET checked_in_at = NULL, checked_in_by = NULL, checked_in_usher_id = NULL, seats_in = 0
      WHERE id = ${id}
      RETURNING ${COLS}`;
    if (rows[0]) await tx`DELETE FROM checkins WHERE guest_id = ${id}`;
    return rows[0] ?? null;
  });
}

export async function getStats(eventId: number): Promise<Stats> {
  const [row] = await sql<Stats[]>`
    SELECT
      count(*)::int AS guests,
      coalesce(sum(seats), 0)::int AS seats,
      count(checked_in_at)::int AS arrived_guests,
      coalesce(sum(seats_in), 0)::int AS arrived_seats
    FROM guests WHERE event_id = ${eventId}`;
  return row;
}

/** Guests with an email, for bulk email invites: the next `limit` after guest id `after`, in id order. */
export async function guestsToEmail(eventId: number, mode: "unsent" | "all", after: number, limit: number): Promise<Guest[]> {
  return sql<Guest[]>`
    SELECT ${COLS} FROM guests
    WHERE event_id = ${eventId} AND email IS NOT NULL AND email <> '' AND id > ${after}
      AND (${mode} = 'all' OR invite_emailed_at IS NULL)
    ORDER BY id
    LIMIT ${limit}`;
}

export async function countToEmail(eventId: number, mode: "unsent" | "all", after: number): Promise<number> {
  const [r] = await sql<{ n: number }[]>`
    SELECT count(*)::int AS n FROM guests
    WHERE event_id = ${eventId} AND email IS NOT NULL AND email <> '' AND id > ${after}
      AND (${mode} = 'all' OR invite_emailed_at IS NULL)`;
  return r.n;
}

/** Invite emails sent app-wide in the last 24 hours (Gmail has a daily cap). */
export async function invitesEmailedToday(): Promise<number> {
  const [r] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM guests WHERE invite_emailed_at > now() - interval '24 hours'`;
  return r.n;
}

export async function markInvite(id: number, how: "emailed" | "shared" | "unsent"): Promise<void> {
  if (how === "emailed") await sql`UPDATE guests SET invite_emailed_at = now() WHERE id = ${id}`;
  else if (how === "shared") await sql`UPDATE guests SET invite_shared_at = now() WHERE id = ${id}`;
  else await sql`UPDATE guests SET invite_shared_at = NULL, invite_emailed_at = NULL WHERE id = ${id}`;
}
