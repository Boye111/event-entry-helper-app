/**
 * Fills the STAGING database with demo accounts, events, guests and ushers with fixed logins, so people and
 * AI testers always start from the same known state. See docs/STAGING.md.
 *
 *   npm run staging:seed              replace the demo accounts (and their events); keep anything testers made
 *   npm run staging:seed -- --fresh   wipe EVERYTHING in staging first, then add the demo data
 *
 * Reads STAGING_DATABASE_URL only (never DATABASE_URL), and refuses to touch a database that isn't marked
 * as staging. The first run on a brand-new, empty database creates that mark (table `staging_marker`).
 * A database that already has accounts or events and no mark (like the live one) is never touched.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { newGuestCode } from "../lib/codes";
import { hashPassword } from "../lib/password";

export const DEMO_PASSWORD = "Ospiti-Staging-1";
export const DEMO_PIN = "123456";
const DEMO_USERS = ["demo-organiser", "demo-helper", "demo-other"];

async function main() {
  const fresh = process.argv.includes("--fresh");
  const url = process.env.STAGING_DATABASE_URL;
  if (!url) throw new Error("STAGING_DATABASE_URL is not set (put the staging Supabase pooler URL in .env).");
  for (const live of [process.env.SUPABASE_DATABASE_URL, process.env.PRODUCTION_DATABASE_URL]) {
    if (live && live.trim() === url.trim()) throw new Error("STAGING_DATABASE_URL is the LIVE database. Stopping.");
  }

  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    await assertStaging(sql);
    await sql.unsafe(readFileSync(join(__dirname, "..", "db", "schema.sql"), "utf8"));
    console.log("Schema applied.");

    if (fresh) {
      await sql`TRUNCATE checkins, guests, ushers, event_helpers, invites, password_resets, email_verifications,
                         activity_log, events, organisers RESTART IDENTITY CASCADE`;
      console.log("Wiped all staging data (--fresh).");
    } else {
      // Deleting an account deletes the events it owns (cascade: guests, ushers, check-ins, helper rows).
      const gone = await sql`DELETE FROM organisers WHERE username IN ${sql(DEMO_USERS)} RETURNING id`;
      if (gone.length) console.log(`Removed the old demo accounts (${gone.length}) and their events.`);
    }
    await sql`UPDATE app_config SET open_signup = true, updated_at = now() WHERE id = 1`;
    await seed(sql);
  } finally {
    await sql.end();
  }
}

/** Refuses unless the database carries the staging mark, or is brand new and empty (then marks it). */
async function assertStaging(sql: postgres.Sql) {
  const [{ marked }] = await sql`SELECT to_regclass('public.staging_marker') IS NOT NULL AS marked`;
  if (marked) return;
  const [{ has_orgs, has_events }] = await sql`
    SELECT to_regclass('public.organisers') IS NOT NULL AS has_orgs, to_regclass('public.events') IS NOT NULL AS has_events`;
  let rows = 0;
  if (has_orgs) rows += (await sql`SELECT count(*)::int AS n FROM organisers`)[0].n;
  if (has_events) rows += (await sql`SELECT count(*)::int AS n FROM events`)[0].n;
  if (rows > 0) {
    throw new Error(
      "This database has accounts or events but is not marked as staging. It may be the LIVE database. Stopping.",
    );
  }
  await sql`CREATE TABLE staging_marker (id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1), created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await sql`ALTER TABLE staging_marker ENABLE ROW LEVEL SECURITY`;
  await sql`INSERT INTO staging_marker DEFAULT VALUES`;
  console.log("New empty database: marked it as staging.");
}

type Guest = {
  code?: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  seats?: number;
  side?: string;
  table?: string;
  /** People already let in (by the demo usher). */
  inAlready?: number;
  rsvp?: "yes" | "no";
};

// Fixed codes (shape checked by lib/codes.ts) so the testing brief can point at known invites.
const WEDDING_GUESTS: Guest[] = [
  { code: "testguest2a", name: "Adaeze Okafor (1 seat, not in yet)", phone: "08031234567", side: "bride", table: "1" },
  { code: "testguest3b", name: "Tunde Bakare (1 seat, ALREADY IN)", phone: "08059876543", side: "groom", table: "3", inAlready: 1 },
  { code: "testguest4c", name: "Mama Ngozi (4 seats, none in)", phone: "07012345678", seats: 4, side: "family", table: "VIP" },
  { code: "testguest5d", name: "Chidi Eze (3 seats, 1 in)", phone: "2348091112222", seats: 3, side: "friends", table: "5", inAlready: 1 },
  { name: "Funmi Adeyemi", email: "funmi@example.com", seats: 2, side: "bride", table: "2", rsvp: "yes" },
  { name: "Emeka Nwosu", phone: "08120001111", side: "groom", table: "4", rsvp: "no" },
  { name: "Halima Bello", phone: "08033334444", email: "halima@example.com", seats: 2, side: "bride", table: "2" },
  { name: "Segun Afolabi", phone: "0809 555 6666", side: "groom", table: "6", rsvp: "yes" },
  { name: "Ngozi Okonkwo", phone: "+234 803 777 8888", seats: 2, side: "family", table: "VIP", inAlready: 2 },
  { name: "Ibrahim Musa", phone: "07055556666", side: "friends", table: "7" },
  { name: "Kemi Adebayo", email: "kemi@example.com", side: "bride", table: "1" },
  { name: "Obinna Eze", phone: "08061112222", seats: 3, side: "groom", table: "8" },
  { name: "Aisha Lawal", phone: "08167778888", side: "friends", table: "7", rsvp: "yes" },
  { name: "Femi Ogunleye", phone: null, email: null, side: "groom", table: "6" },
  { name: "Bisola Martins", phone: "09012223333", seats: 2, side: "bride", table: "3" },
];

async function seed(sql: postgres.Sql) {
  const hash = await hashPassword(DEMO_PASSWORD);
  const account = async (username: string, role: "organiser" | "helper", fullName: string) => {
    const [row] = await sql<{ id: number }[]>`
      INSERT INTO organisers (username, email, password_hash, role, full_name, email_verified_at)
      VALUES (${username}, ${username + "@example.com"}, ${hash}, ${role}, ${fullName}, now())
      RETURNING id`;
    return row.id;
  };
  const organiser = await account("demo-organiser", "organiser", "Demo Organiser");
  const helper = await account("demo-helper", "helper", "Demo Helper");
  const other = await account("demo-other", "organiser", "Another Organiser");

  const event = async (owner: number, name: string, type: string, hosts: string, days: number, venue: string) => {
    const [row] = await sql<{ id: number }[]>`
      INSERT INTO events (organiser_id, name, type, hosts, event_date, venue, dress_code, note)
      VALUES (${owner}, ${name}, ${type}, ${hosts}, now() + make_interval(days => ${days}), ${venue},
              'Emerald green & gold', 'Demo event on the staging site. Fake guests, fake numbers.')
      RETURNING id`;
    return row.id;
  };
  const wedding = await event(organiser, "Tunde & Bisi's Wedding (demo)", "wedding", "Tunde & Bisi", 14, "Eko Hotel, Victoria Island, Lagos");
  const birthday = await event(organiser, "Mum's 60th (demo)", "birthday", "Mrs Folake Adeyemi", 40, "Ikeja GRA, Lagos");
  const otherEvent = await event(other, "Someone else's party (demo)", "party", "Kunle", 7, "Lekki Phase 1, Lagos");
  await sql`INSERT INTO event_helpers (event_id, organiser_id) VALUES (${wedding}, ${helper})`;

  const usher = async (eventId: number, token: string, name: string) => {
    const [row] = await sql<{ id: number }[]>`
      INSERT INTO ushers (event_id, token, name, phone, pin) VALUES (${eventId}, ${token}, ${name}, '08000000000', ${DEMO_PIN})
      RETURNING id`;
    return row.id;
  };
  const gateUsher = await usher(wedding, "testusher2gate2a", "Demo Usher (gate)");
  await usher(otherEvent, "testusher2away2a", "Demo Usher (other event)");

  const addGuests = async (eventId: number, list: Guest[], usherId: number | null) => {
    for (const g of list) {
      const seats = g.seats ?? 1;
      const inAlready = g.inAlready ?? 0;
      const [row] = await sql<{ id: number }[]>`
        INSERT INTO guests (event_id, code, name, phone, email, seats, side, table_no, seats_in,
                            checked_in_at, checked_in_by, checked_in_usher_id, rsvp_status, rsvp_count, rsvp_at)
        VALUES (${eventId}, ${g.code ?? newGuestCode()}, ${g.name}, ${g.phone ?? null}, ${g.email ?? null}, ${seats},
                ${g.side ?? null}, ${g.table ?? null}, ${inAlready},
                ${inAlready ? sql`now() - interval '20 minutes'` : null},
                ${inAlready ? "Demo Usher (gate)" : null}, ${inAlready ? usherId : null},
                ${g.rsvp ?? null}, ${g.rsvp === "yes" ? seats : g.rsvp === "no" ? 0 : null},
                ${g.rsvp ? sql`now() - interval '2 days'` : null})
        RETURNING id`;
      if (inAlready) {
        await sql`INSERT INTO checkins (event_id, guest_id, people, usher_id, usher_name, at)
                  VALUES (${eventId}, ${row.id}, ${inAlready}, ${usherId}, 'Demo Usher (gate)', now() - interval '20 minutes')`;
      }
    }
  };
  await addGuests(wedding, WEDDING_GUESTS, gateUsher);
  await addGuests(birthday, [
    { name: "Auntie Bukola", phone: "08030001111", seats: 2 },
    { name: "Uncle Dapo", phone: "08030002222" },
    { name: "Cousin Tolu", email: "tolu@example.com" },
  ], null);
  await addGuests(otherEvent, [
    { code: "testguest6e", name: "Guest of ANOTHER organiser", phone: "08030003333" },
    { name: "Yemi Alade (not the singer)", phone: "08030004444", seats: 2 },
  ], null);

  console.log(`
Staging demo data ready. Password for every demo account: ${DEMO_PASSWORD}
  demo-organiser  owns "Tunde & Bisi's Wedding (demo)" and "Mum's 60th (demo)"
  demo-helper     helper on the wedding only
  demo-other      a different organiser (their event must stay invisible to the two above)
Usher link (wedding):     /scan/join/testusher2gate2a   PIN ${DEMO_PIN}
Usher link (other event): /scan/join/testusher2away2a   PIN ${DEMO_PIN}
Invites: /invite/testguest2a (1 seat, not in) · testguest3b (already in) · testguest4c (4 seats)
         testguest5d (3 seats, 1 in) · testguest6e (another organiser's event)`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
