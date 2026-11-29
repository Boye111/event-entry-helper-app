export type Guest = {
  id: number;
  event_id: number;
  code: string;
  name: string;
  phone: string | null;
  email: string | null;
  seats: number;
  /** People already admitted on this invite (0..seats). An invite can be used in parts until all are in. */
  seats_in: number;
  side: string | null;
  table_no: string | null;
  /** FIRST arrival on this invite (null = nobody in yet). */
  checked_in_at: string | null;
  checked_in_by: string | null;
  created_at: string;
  /** Answer from the invite page: "yes" / "no", or null = no reply yet. */
  rsvp_status: "yes" | "no" | null;
  /** People coming (0 for "no"), never more than seats. */
  rsvp_count: number | null;
  rsvp_note: string | null;
  rsvp_at: string | null;
  /** When the invite email last went out / the organiser last sent it by WhatsApp or another app. */
  invite_emailed_at: string | null;
  invite_shared_at: string | null;
};

/** One admit at the gate: some or all of an invite's people. */
export type Entry = { people: number; at: string; by: string };

/** An admit as listed on the scanner's "Let in" tab (read only). */
export type EntryRow = Entry & { id: number; guest_name: string; seats: number; seats_in: number; table_no: string | null; side: string | null };

export type EventDetails = {
  id: number;
  /** Owner. Null only for events made before organiser accounts existed (super admin sees them). */
  organiser_id: number | null;
  public_id: string;
  name: string;
  type: string;
  hosts: string | null;
  event_date: string | null;
  venue: string | null;
  dress_code: string | null;
  note: string | null;
  /** Changes on each upload; null = no photo. Used for cache-busting /api/photo/<public_id>?v= */
  photo_version: string | null;
  /** Invite card look (stored JSON; read it with readDesign() from lib/cardDesign.ts). */
  card_design: unknown;
  /** Guests may answer Coming / Not coming on their invite page. */
  rsvp_enabled: boolean;
  created_at: string;
};

export type EventSummary = EventDetails & Stats;

export type Stats = {
  guests: number;
  seats: number;
  arrived_guests: number;
  arrived_seats: number;
};

export type CheckinResult =
  /** `people` came in on this scan; `entries` = every admit on this invite so far (newest first). */
  | { status: "admitted"; guest: Guest; people: number; checkedInAt: string; checkedInBy: string; entries: Entry[] }
  /** Several people still to come on this invite: the usher picks how many are entering now. Nothing written. */
  | { status: "choose"; guest: Guest; remaining: number; entries: Entry[]; /** someone else used seats meanwhile */ changed?: boolean }
  /** Every seat on this invite has already come in. */
  | { status: "already_used"; guest: Guest; checkedInAt: string; checkedInBy: string; entries: Entry[] }
  | { status: "invalid" }
  /** Real code, but for a different event than the one this scanner is working */
  | { status: "wrong_event" };

export type Usher = {
  id: number;
  event_id: number;
  token: string;
  name: string;
  phone: string | null;
  pin: string;
  active: boolean;
  version: number;
  last_login_at: string | null;
  created_at: string;
  /** People this usher let in (sum over their admits) */
  admitted: number;
};
