import "server-only";
import type { TransactionSql } from "postgres";
import { sql } from "./db";

/** "organiser" can create events; "helper" only works on events they've been added to. */
export type OrganiserRole = "organiser" | "helper";
export type Organiser = {
  id: number;
  username: string;
  email: string | null;
  password_hash: string;
  role: OrganiserRole;
  active: boolean;
  version: number;
  full_name: string | null;
  phone: string | null;
  business_name: string | null;
  guide_hidden_at: string | null;
  profile_reminder_hidden_at: string | null;
  last_login_at: string | null;
  email_verified_at: string | null;
  tour_seen_at: string | null;
  created_at: string;
};

const COLS = sql`id, username, email, password_hash, role, active, version, full_name, phone, business_name,
  guide_hidden_at, profile_reminder_hidden_at, last_login_at, email_verified_at, tour_seen_at, created_at`;

/** Show the finish-your-profile banner? Until it's complete, once per login ("Not now" lasts until the next login). */
export function remindProfile(o: Organiser): boolean {
  if (missingProfile(o).length === 0) return false;
  if (!o.profile_reminder_hidden_at) return true;
  return !!o.last_login_at && new Date(o.last_login_at) > new Date(o.profile_reminder_hidden_at);
}

/** What the profile still needs before we stop reminding them (empty = complete). */
export function missingProfile(o: Pick<Organiser, "full_name" | "email" | "phone">): string[] {
  const missing: string[] = [];
  if (!o.full_name?.trim()) missing.push("full name");
  if (!o.email?.trim()) missing.push("email");
  if (!o.phone?.trim()) missing.push("phone number");
  return missing;
}

/** Name to greet people with: their full name if they gave one, else the username. */
export function displayName(o: Pick<Organiser, "full_name" | "username">): string {
  return o.full_name?.trim() || o.username;
}

export async function getOrganiserByUsername(username: string): Promise<Organiser | null> {
  const rows = await sql<Organiser[]>`SELECT ${COLS} FROM organisers WHERE username = ${username.trim().toLowerCase()}`;
  return rows[0] ?? null;
}

/** Accounts using this email (case-insensitive). Used for login-by-email and forgot password. */
export async function getOrganisersByEmail(email: string): Promise<Organiser[]> {
  return sql<Organiser[]>`SELECT ${COLS} FROM organisers WHERE lower(email) = ${email.trim().toLowerCase()} ORDER BY id`;
}

/** True when another account already uses this email. */
export async function emailTaken(email: string, exceptId = 0): Promise<boolean> {
  const rows = await sql`
    SELECT 1 FROM organisers WHERE lower(email) = ${email.trim().toLowerCase()} AND id <> ${exceptId} LIMIT 1`;
  return rows.length > 0;
}

export async function getOrganiser(id: number): Promise<Organiser | null> {
  if (!Number.isInteger(id)) return null;
  const rows = await sql<Organiser[]>`SELECT ${COLS} FROM organisers WHERE id = ${id}`;
  return rows[0] ?? null;
}

class SignupError extends Error {
  constructor(public kind: "invite" | "username" | "owner" | "email" | "closed") {
    super(kind);
  }
}

type Tx = TransactionSql<Record<string, never>>;

/** Uses up an open invite (conditional UPDATE, so one link can never be used twice, even at the same moment). */
async function claimInvite(tx: Tx, token: string) {
  const [invite] = await tx<{ id: number; event_id: number | null }[]>`
    UPDATE invites SET used_at = now()
    WHERE token = ${token} AND used_at IS NULL AND revoked_at IS NULL AND expires_at > now()
    RETURNING id, event_id`;
  if (!invite) throw new SignupError("invite");
  return invite;
}

export type NewAccount = { username: string; email: string; fullName: string | null; passwordHash: string };
export type SignupResult = { organiser: Organiser } | { error: "invite" | "username" | "email" | "closed" };

async function insertAccount(tx: Tx, a: NewAccount, role: OrganiserRole, inviteId: number | null): Promise<Organiser> {
  // One account per email: the email is how "forgot password" finds the account.
  const dup = await tx`SELECT 1 FROM organisers WHERE lower(email) = ${a.email.toLowerCase()} LIMIT 1`;
  if (dup.length) throw new SignupError("email");
  const [org] = await tx<Organiser[]>`
    INSERT INTO organisers (username, email, full_name, password_hash, role, invite_id)
    VALUES (${a.username.toLowerCase()}, ${a.email.toLowerCase()}, ${a.fullName}, ${a.passwordHash}, ${role}, ${inviteId})
    ON CONFLICT (username) DO NOTHING
    RETURNING ${COLS}`;
  if (!org) throw new SignupError("username");
  return org;
}

/**
 * New account from an invite, in one transaction. A super admin invite makes an organiser; an event
 * invite makes a helper on that event. A taken username or email rolls back, so the invite stays usable.
 */
export async function signupWithInvite(token: string, a: NewAccount): Promise<SignupResult> {
  try {
    return await sql.begin(async (tx) => {
      const invite = await claimInvite(tx, token);
      const org = await insertAccount(tx, a, invite.event_id ? "helper" : "organiser", invite.id);
      await tx`UPDATE invites SET used_by = ${org.id} WHERE id = ${invite.id}`;
      if (invite.event_id) {
        await tx`INSERT INTO event_helpers (event_id, organiser_id) VALUES (${invite.event_id}, ${org.id})`;
      }
      return { organiser: org };
    });
  } catch (e) {
    if (e instanceof SignupError && e.kind !== "owner") return { error: e.kind };
    throw e;
  }
}

/** Open sign-up from the landing page (only while the super admin has it switched on): a new organiser. */
export async function signupOpen(a: NewAccount): Promise<SignupResult> {
  try {
    return await sql.begin(async (tx) => {
      const [cfg] = await tx<{ open_signup: boolean }[]>`SELECT open_signup FROM app_config WHERE id = 1`;
      if (!cfg?.open_signup) throw new SignupError("closed");
      return { organiser: await insertAccount(tx, a, "organiser", null) };
    });
  } catch (e) {
    if (e instanceof SignupError && e.kind !== "owner") return { error: e.kind };
    throw e;
  }
}

/** Someone who already has an account accepts a helper invite. Returns the event id, or an error. */
export async function joinEventWithInvite(
  token: string,
  organiserId: number,
): Promise<{ eventId: number; eventName: string } | { error: "invite" | "owner" }> {
  try {
    return await sql.begin(async (tx) => {
      const invite = await claimInvite(tx, token);
      if (!invite.event_id) throw new SignupError("invite"); // organiser invites are for new accounts only
      const [ev] = await tx<{ organiser_id: number | null; name: string }[]>`
        SELECT organiser_id, name FROM events WHERE id = ${invite.event_id}`;
      if (ev?.organiser_id === organiserId) throw new SignupError("owner");
      await tx`UPDATE invites SET used_by = ${organiserId} WHERE id = ${invite.id}`;
      await tx`
        INSERT INTO event_helpers (event_id, organiser_id) VALUES (${invite.event_id}, ${organiserId})
        ON CONFLICT DO NOTHING`;
      return { eventId: invite.event_id, eventName: ev?.name ?? "" };
    });
  } catch (e) {
    if (e instanceof SignupError && (e.kind === "invite" || e.kind === "owner")) return { error: e.kind };
    throw e;
  }
}

export async function markOrganiserLogin(id: number) {
  await sql`UPDATE organisers SET last_login_at = now() WHERE id = ${id}`;
}

/** `logoutEverywhere` bumps the version, which ends every session of this account (used for resets). */
export async function setOrganiserPassword(id: number, passwordHash: string, logoutEverywhere = false) {
  await sql`
    UPDATE organisers SET password_hash = ${passwordHash},
      version = CASE WHEN ${logoutEverywhere} THEN version + 1 ELSE version END
    WHERE id = ${id}`;
}

export type ProfileInput = {
  full_name: string | null;
  email: string | null;
  phone: string | null;
  business_name: string | null;
};

/** Saves the profile. A new email address needs confirming again; returns true when the email changed. */
export async function updateProfile(id: number, p: ProfileInput): Promise<boolean> {
  const [r] = await sql<{ changed: boolean }[]>`
    UPDATE organisers o SET full_name = ${p.full_name}, email = ${p.email}, phone = ${p.phone},
      business_name = ${p.business_name},
      email_verified_at = CASE WHEN lower(coalesce(${p.email}, '')) = lower(coalesce(old.email, ''))
                               THEN o.email_verified_at ELSE NULL END
    FROM organisers old
    WHERE o.id = ${id} AND old.id = o.id
    RETURNING lower(coalesce(${p.email}, '')) <> lower(coalesce(old.email, '')) AS changed`;
  return !!r?.changed;
}

/** Welcome tour finished or skipped (true), or "show it again" (false). */
export async function setTourSeen(id: number, seen: boolean) {
  await sql`UPDATE organisers SET tour_seen_at = ${seen ? new Date() : null} WHERE id = ${id}`;
}

/** "Not now" on the profile banner: hidden until the next login. */
export async function hideProfileReminder(id: number) {
  await sql`UPDATE organisers SET profile_reminder_hidden_at = now() WHERE id = ${id}`;
}

/** Hide (true) or bring back (false) the getting-started checklist on /dashboard. */
export async function setGuideHidden(id: number, hidden: boolean) {
  await sql`UPDATE organisers SET guide_hidden_at = ${hidden ? new Date() : null} WHERE id = ${id}`;
}

// ---------------------------------------------------------------- helpers on an event

export type Helper = { id: number; username: string; full_name: string | null; email: string | null; added_at: string };

export async function listHelpers(eventId: number): Promise<Helper[]> {
  return sql<Helper[]>`
    SELECT o.id, o.username, o.full_name, o.email, h.added_at
    FROM event_helpers h JOIN organisers o ON o.id = h.organiser_id
    WHERE h.event_id = ${eventId} ORDER BY h.added_at`;
}

/** Returns the removed helper's username, or null if they weren't on this event. */
export async function removeHelper(eventId: number, organiserId: number): Promise<string | null> {
  const rows = await sql<{ username: string }[]>`
    DELETE FROM event_helpers h USING organisers o
    WHERE h.event_id = ${eventId} AND h.organiser_id = ${organiserId} AND o.id = h.organiser_id
    RETURNING o.username`;
  return rows[0]?.username ?? null;
}

// ---------------------------------------------------------------- super admin

export type OrganiserSummary = {
  id: number;
  username: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: OrganiserRole;
  active: boolean;
  created_at: string;
  last_login_at: string | null;
  invite_label: string | null;
  max_events: number | null;
  max_guests_per_event: number | null;
  email_verified_at: string | null;
  events: number;
  helping: number;
  guests: number;
  arrived: number;
};

export async function listOrganisers(): Promise<OrganiserSummary[]> {
  return sql<OrganiserSummary[]>`
    SELECT o.id, o.username, o.full_name, o.email, o.phone, o.role, o.active, o.created_at, o.last_login_at,
      i.label AS invite_label, o.max_events, o.max_guests_per_event, o.email_verified_at,
      (SELECT count(*)::int FROM events e WHERE e.organiser_id = o.id) AS events,
      (SELECT count(*)::int FROM event_helpers h WHERE h.organiser_id = o.id) AS helping,
      (SELECT count(*)::int FROM guests g JOIN events e ON e.id = g.event_id WHERE e.organiser_id = o.id) AS guests,
      (SELECT count(g.checked_in_at)::int FROM guests g JOIN events e ON e.id = g.event_id WHERE e.organiser_id = o.id) AS arrived
    FROM organisers o LEFT JOIN invites i ON i.id = o.invite_id
    ORDER BY (o.role = 'organiser') DESC, o.created_at`;
}

/** Turning off also logs them out everywhere. */
export async function setOrganiserActive(id: number, active: boolean): Promise<boolean> {
  const rows = await sql`UPDATE organisers SET active = ${active}, version = version + 1 WHERE id = ${id} RETURNING id`;
  return rows.length === 1;
}

/** Super admin: let a helper create their own events (or take that away). */
export async function setOrganiserRole(id: number, role: OrganiserRole): Promise<boolean> {
  const rows = await sql`UPDATE organisers SET role = ${role} WHERE id = ${id} RETURNING id`;
  return rows.length === 1;
}

/** Super admin: per-account limits (null = use the app-wide default). */
export async function setOrganiserLimits(id: number, maxEvents: number | null, maxGuests: number | null): Promise<boolean> {
  const rows = await sql`
    UPDATE organisers SET max_events = ${maxEvents}, max_guests_per_event = ${maxGuests} WHERE id = ${id} RETURNING id`;
  return rows.length === 1;
}

/** Deletes the account with all events it OWNS (their guests and ushers too). Helper places just go. */
export async function deleteOrganiser(id: number): Promise<boolean> {
  const rows = await sql`DELETE FROM organisers WHERE id = ${id} RETURNING id`;
  return rows.length === 1;
}

export type AppStats = {
  organisers: number;
  helpers: number;
  active_accounts: number;
  signups_7d: number;
  events: number;
  unowned_events: number;
  upcoming_events: number;
  guests: number;
  seats: number;
  arrived: number;
  arrived_7d: number;
  ushers: number;
  open_invites: number;
};

export async function appStats(): Promise<AppStats> {
  const [r] = await sql<AppStats[]>`
    SELECT
      (SELECT count(*)::int FROM organisers WHERE role = 'organiser') AS organisers,
      (SELECT count(*)::int FROM organisers WHERE role = 'helper') AS helpers,
      (SELECT count(*)::int FROM organisers WHERE active) AS active_accounts,
      (SELECT count(*)::int FROM organisers WHERE created_at >= now() - interval '7 days') AS signups_7d,
      (SELECT count(*)::int FROM events) AS events,
      (SELECT count(*)::int FROM events WHERE organiser_id IS NULL) AS unowned_events,
      (SELECT count(*)::int FROM events WHERE event_date >= now() - interval '1 day') AS upcoming_events,
      (SELECT count(*)::int FROM guests) AS guests,
      (SELECT coalesce(sum(seats), 0)::int FROM guests) AS seats,
      (SELECT count(checked_in_at)::int FROM guests) AS arrived,
      (SELECT count(*)::int FROM guests WHERE checked_in_at >= now() - interval '7 days') AS arrived_7d,
      (SELECT count(*)::int FROM ushers) AS ushers,
      (SELECT count(*)::int FROM invites WHERE event_id IS NULL AND used_at IS NULL AND revoked_at IS NULL
         AND expires_at > now()) AS open_invites`;
  return r;
}
