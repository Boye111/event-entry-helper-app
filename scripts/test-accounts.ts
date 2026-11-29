/**
 * Accounts, profile, password reset, limits, card design and activity log, against a running server.
 *   npm run test:accounts            (uses http://localhost:3000; super admin = ADMIN_PASSWORD from .env)
 * Needs DATABASE_URL too: it plants a password-reset link directly (emails can't be read from a test).
 * Creates throwaway zz-… accounts and events and removes them. Restart the server before re-running
 * (sign-up / login rate limits).
 */
import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import postgres from "postgres";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
let failures = 0;

function check(label: string, cond: boolean, extra?: unknown) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
  if (!cond) {
    failures++;
    if (extra !== undefined) console.log("      ", JSON.stringify(extra));
  }
}

const cookieOf = (res: Response) => res.headers.get("set-cookie")?.split(";")[0] ?? "";
const send = (method: string, path: string, cookie: string, body?: object) =>
  fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", cookie },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
const post = (p: string, c: string, b?: object) => send("POST", p, c, b);
const get = (p: string, c: string) => send("GET", p, c);
const login = (username: string, password: string) => post("/api/auth/login", "", { username, password });

async function main() {
  const db = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
  const superRes = await post("/api/auth/admin", "", { password: process.env.ADMIN_PASSWORD });
  if (superRes.status !== 200) throw new Error(`super admin login failed: ${superRes.status}`);
  const SUPER = cookieOf(superRes);
  const before = (await (await get("/api/admin/config", SUPER)).json()).config;
  await send("PUT", "/api/admin/config", SUPER, { ...before, open_signup: true });

  const stamp = Date.now().toString(36);
  const userA = `zz-oa-${stamp}`, userB = `zz-ob-${stamp}`;
  const emailA = `${userA}@example.com`;

  // --- open sign-up
  const sA = await post("/api/auth/signup", "", { fullName: "Ada Test", username: userA, email: emailA, password: "password-123" });
  check("open sign-up works without an invite", sA.status === 201, sA.status);
  let A = cookieOf(sA);
  check("same username -> 409", (await post("/api/auth/signup", "", { username: userA, email: `x-${emailA}`, password: "password-123" })).status === 409);
  check("same email (any case) -> 409", (await post("/api/auth/signup", "", { username: `zz-oc-${stamp}`, email: emailA.toUpperCase(), password: "password-123" })).status === 409);
  const sB = await post("/api/auth/signup", "", { username: userB, email: `${userB}@example.com`, password: "password-123" });
  check("second account signs up", sB.status === 201);
  const B = cookieOf(sB);
  check("signed-up account can open the dashboard", (await get("/dashboard", A)).status === 200);
  check("signup page sends a logged-in account to the dashboard", (await get("/signup", A)).status === 307);

  // --- sign-up paused
  check("organiser can't change app settings -> 403", (await send("PUT", "/api/admin/config", A, { ...before, open_signup: false })).status === 403);
  check("super admin pauses sign-up", (await send("PUT", "/api/admin/config", SUPER, { ...before, open_signup: false })).status === 200);
  check("open sign-up refused while paused -> 403", (await post("/api/auth/signup", "", { username: `zz-od-${stamp}`, email: `zz-od-${stamp}@example.com`, password: "password-123" })).status === 403);
  check("sign-up page says paused", (await (await get("/signup", "")).text()).includes("paused"));
  await send("PUT", "/api/admin/config", SUPER, { ...before, open_signup: true });

  // --- login by email
  check("login with email works", (await login(emailA.toUpperCase(), "password-123")).status === 200);
  check("login with email + wrong password -> 401", (await login(emailA, "nope-nope")).status === 401);

  // --- profile
  check("profile: bad phone -> 400", (await send("PATCH", "/api/org/account", A, { full_name: "Ada", email: emailA, phone: "abc" })).status === 400);
  check("profile: another account's email -> 409", (await send("PATCH", "/api/org/account", A, { full_name: "Ada", email: `${userB}@example.com`, phone: null })).status === 409);
  check("profile saved", (await send("PATCH", "/api/org/account", A, { full_name: "Ada Lovelace", email: emailA, phone: "0803 123 4567", business_name: "ZZ Events" })).status === 200);
  const settings = await (await get("/dashboard/settings", A)).text();
  check("settings page shows the saved profile", settings.includes("Ada Lovelace") && settings.includes("ZZ Events"));
  check("prefs: hide guide", (await post("/api/org/account/prefs", A, { guideHidden: true })).status === 200);
  check("prefs: profile reminder later", (await post("/api/org/account/prefs", A, { profileLater: true })).status === 200);
  check("prefs: nonsense -> 400", (await post("/api/org/account/prefs", A, { profileLater: false })).status === 400);
  check("old account page redirects to settings", (await get("/dashboard/account", A)).status === 307);

  // --- password change
  const A2 = cookieOf(await login(userA, "password-123")); // a second "phone"
  check("change password: wrong current -> 401", (await post("/api/org/account/password", A, { currentPassword: "wrong", newPassword: "password-456" })).status === 401);
  const ch = await post("/api/org/account/password", A, { currentPassword: "password-123", newPassword: "password-456" });
  check("change password works", ch.status === 200);
  A = cookieOf(ch) || A;
  check("this phone stays logged in", (await get("/api/org/events", A)).status === 200);
  check("the other phone is logged out", (await get("/api/org/events", A2)).status === 401);

  // --- forgot / reset
  const f1 = await (await post("/api/auth/forgot", "", { identifier: userA })).json();
  const f2 = await (await post("/api/auth/forgot", "", { identifier: `no-such-${stamp}` })).json();
  check("forgot password answers the same for real and unknown accounts", JSON.stringify(f1) === JSON.stringify(f2), { f1, f2 });
  // A reset link planted straight in the DB (the real one only travels by email). Same shape as real ones.
  const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
  const randomToken = () => Array.from(randomBytes(32), (b) => ALPHABET[b % ALPHABET.length]).join("");
  const real = randomToken();
  const token = randomToken(); // never stored: a wrong link
  const [orgA] = await db<{ id: number }[]>`SELECT id FROM organisers WHERE username = ${userA}`;
  await db`INSERT INTO password_resets (organiser_id, token_hash, expires_at)
           VALUES (${orgA.id}, ${createHash("sha256").update(real).digest("hex")}, now() + interval '1 hour')`;
  const page = await (await get(`/reset-password/${real}`, "")).text();
  check("reset page names the account", page.includes(userA));
  check("wrong reset link says expired", (await (await get(`/reset-password/${token}`, "")).text()).includes("expired"));
  check("reset: short password -> 400", (await post("/api/auth/reset", "", { token: real, password: "short" })).status === 400);
  const rs = await post("/api/auth/reset", "", { token: real, password: "password-789" });
  check("reset sets the password and logs in", rs.status === 200 && !!cookieOf(rs));
  check("reset link works only once -> 410", (await post("/api/auth/reset", "", { token: real, password: "password-000" })).status === 410);
  check("reset logs out the old session", (await get("/api/org/events", A)).status === 401);
  check("new password works", (await login(userA, "password-789")).status === 200);
  A = cookieOf(rs);

  // --- limits
  check("super admin sets A's limits (1 event, 2 guests)", (await send("PATCH", `/api/admin/organisers/${orgA.id}`, SUPER, { maxEvents: 1, maxGuestsPerEvent: 2 })).status === 200);
  check("limits: bad value -> 400", (await send("PATCH", `/api/admin/organisers/${orgA.id}`, SUPER, { maxEvents: -1, maxGuestsPerEvent: 2 })).status === 400);
  const ev = (await (await post("/api/org/events", A, { name: "ZZ limits", type: "wedding", hosts: "Ada & Charles" })).json()).event;
  check("first event allowed", !!ev?.id);
  check("second event refused at the limit -> 403", (await post("/api/org/events", A, { name: "ZZ second", type: "party" })).status === 403);
  const g1 = await post(`/api/org/events/${ev.id}/guests`, A, { name: "Guest 1", seats: 1 });
  const g2 = await post(`/api/org/events/${ev.id}/guests`, A, { name: "Guest 2", seats: 1 });
  check("two guests allowed", g1.status === 201 && g2.status === 201);
  check("third guest refused at the limit -> 403", (await post(`/api/org/events/${ev.id}/guests`, A, { name: "Guest 3", seats: 1 })).status === 403);
  check("import over the limit refused -> 403", (await post(`/api/org/events/${ev.id}/import`, A, { rows: [{ name: "X", seats: 1 }] })).status === 403);
  check("back to default limits", (await send("PATCH", `/api/admin/organisers/${orgA.id}`, SUPER, { maxEvents: null, maxGuestsPerEvent: null })).status === 200);
  check("now a third guest is fine", (await post(`/api/org/events/${ev.id}/guests`, A, { name: "Guest 3", seats: 2 })).status === 201);

  // --- card design
  const design = { theme: "royal", accent: "#aa3366", font: "script", frame: "double", kicker: "Together with their families", greeting: "Our dear", message: "Dinner and dancing to follow", showPhoto: true };
  check("bad card design -> 400", (await send("PUT", `/api/org/events/${ev.id}/card`, A, { ...design, theme: "neon" })).status === 400);
  check("bad accent colour -> 400", (await send("PUT", `/api/org/events/${ev.id}/card`, A, { ...design, accent: "red" })).status === 400);
  check("card design saved", (await send("PUT", `/api/org/events/${ev.id}/card`, A, design)).status === 200);
  check("other organiser can't save A's design -> 404", (await send("PUT", `/api/org/events/${ev.id}/card`, B, design)).status === 404);
  check("other organiser can't preview A's card -> 404", (await get(`/api/org/events/${ev.id}/card`, B)).status === 404);
  check("other organiser can't open A's card page -> 404", (await get(`/dashboard/events/${ev.id}/card`, B)).status === 404);
  const preview = await get(`/api/org/events/${ev.id}/card?d=${encodeURIComponent(JSON.stringify({ ...design, theme: "emerald" }))}`, A);
  check("card preview is an image", preview.status === 200 && (preview.headers.get("content-type") ?? "").startsWith("image/png"));
  check("card page opens", (await get(`/dashboard/events/${ev.id}/card`, A)).status === 200);
  const guests = (await (await get(`/api/org/events/${ev.id}/guests`, A)).json()).guests as { id: number; code: string; name: string }[];
  const invite = await (await get(`/invite/${guests[0].code}`, "")).text();
  check("invite page uses the design's wording", invite.includes("Together with their families") && invite.includes("Our dear"));
  const cardImg = await get(`/api/card/${guests[0].code}`, "");
  check("guest's card renders with the design", cardImg.status === 200 && (cardImg.headers.get("content-type") ?? "").startsWith("image/png"));
  const og = await get(`/api/og/${guests[0].code}`, "");
  check("WhatsApp preview still renders", og.status === 200);

  // --- activity log
  check("delete a guest", (await send("DELETE", `/api/org/guests/${guests[0].id}`, A)).status === 200);
  const team = await (await get(`/dashboard/events/${ev.id}/team`, A)).text();
  check("event activity shows the deleted guest", team.includes("deleted a guest") && team.includes(guests[0].name));
  check("event activity shows the card change", team.includes("changed the invite card design"));
  const adminPage = await (await get("/admin", SUPER)).text();
  check("super admin activity shows limits and sign-ups", adminPage.includes("changed an account") && adminPage.includes("signed up"));
  check("super admin page shows the full name", adminPage.includes("Ada Lovelace"));

  // --- getting started
  await post("/api/org/account/prefs", A, { guideHidden: false });
  const dash = await (await get("/dashboard?welcome=1", A)).text();
  check("dashboard shows the welcome checklist", dash.includes("Welcome, Ada") && dash.includes("Design the invite card"));

  // --- RSVP (never a check-in)
  const list = (await (await get(`/api/org/events/${ev.id}/guests`, A)).json()).guests as {
    id: number; code: string; seats: number; rsvp_status: string | null; rsvp_count: number | null; checked_in_at: string | null;
  }[];
  const two = list.find((g) => g.seats === 2)!;
  const one = list.find((g) => g.seats === 1)!;
  const rsvp = (code: string, body: object) => post(`/api/rsvp/${code}`, "", body);
  check("RSVP: unknown code -> 404", (await rsvp("zzzzzzzzzzz", { status: "yes" })).status === 404);
  check("RSVP: bad answer -> 400", (await rsvp(two.code, { status: "maybe" })).status === 400);
  const r1 = await rsvp(two.code, { status: "yes", count: 9, note: "Can't wait!" });
  const r1b = await r1.json().catch(() => ({}));
  check("RSVP yes saved, count capped at the invite's seats", r1.status === 200 && r1b.rsvp?.count === 2, r1b);
  check("RSVP no saved", (await rsvp(one.code, { status: "no" })).status === 200);
  const after = (await (await get(`/api/org/events/${ev.id}/guests`, A)).json()).guests as typeof list;
  const twoAfter = after.find((g) => g.id === two.id)!;
  check("organiser sees the RSVP", twoAfter.rsvp_status === "yes" && after.find((g) => g.id === one.id)!.rsvp_status === "no");
  check("RSVP did NOT check the guest in", twoAfter.checked_in_at === null);
  const csv = await (await get(`/api/org/events/${ev.id}/export`, A)).text();
  check("CSV export includes RSVP answers", csv.includes("rsvp") && csv.includes("coming") && csv.includes("Can't wait!"));
  const invitePage = await (await get(`/invite/${two.code}`, "")).text();
  check("invite page shows the saved answer", invitePage.includes("You said you") || invitePage.includes("coming"));
  check("event: turn RSVP off", (await send("PATCH", `/api/org/events/${ev.id}`, A, { name: "ZZ limits", type: "wedding", hosts: "Ada & Charles", rsvp_enabled: false })).status === 200);
  check("RSVP refused while turned off -> 409", (await rsvp(two.code, { status: "no" })).status === 409);
  await send("PATCH", `/api/org/events/${ev.id}`, A, { name: "ZZ limits", type: "wedding", hosts: "Ada & Charles", rsvp_enabled: true });
  check("scanning a 2-seat invite asks how many", (await (await post("/api/checkin", A, { code: two.code, eventId: ev.id })).json()).status === "choose");
  check("organiser scans 1 of 2 in", (await (await post("/api/checkin", A, { code: two.code, eventId: ev.id, people: 1 })).json()).status === "admitted");
  check("RSVP refused after check-in -> 409", (await rsvp(two.code, { status: "no" })).status === 409);

  // --- email confirmation (link planted in the DB, as with the reset link)
  const [cur] = await db<{ email: string }[]>`SELECT email FROM organisers WHERE id = ${orgA.id}`;
  const vtoken = randomToken();
  await db`INSERT INTO email_verifications (organiser_id, email, token_hash, expires_at)
           VALUES (${orgA.id}, ${cur.email.toLowerCase()}, ${createHash("sha256").update(vtoken).digest("hex")}, now() + interval '1 day')`;
  check("confirm page says confirmed", (await (await get(`/verify-email/${vtoken}`, "")).text()).includes("Email confirmed"));
  const [v1] = await db<{ email_verified_at: Date | null }[]>`SELECT email_verified_at FROM organisers WHERE id = ${orgA.id}`;
  check("email is marked confirmed", !!v1.email_verified_at);
  check("confirm link works once", (await (await get(`/verify-email/${vtoken}`, "")).text()).includes("doesn"));
  check("resend when already confirmed is harmless", (await post("/api/org/account/verify", A)).status === 200);
  await send("PATCH", "/api/org/account", A, { full_name: "Ada Lovelace", email: `new-${emailA}`, phone: "0803 123 4567", business_name: null });
  const [v2] = await db<{ email_verified_at: Date | null }[]>`SELECT email_verified_at FROM organisers WHERE id = ${orgA.id}`;
  check("changing the email needs confirming again", v2.email_verified_at === null);

  // --- tour + privacy
  check("tour: mark seen", (await post("/api/org/account/prefs", A, { tourSeen: true })).status === 200);
  const [t1] = await db<{ tour_seen_at: Date | null }[]>`SELECT tour_seen_at FROM organisers WHERE id = ${orgA.id}`;
  check("tour seen is saved", !!t1.tour_seen_at);
  check("privacy policy page opens", (await get("/privacy", "")).status === 200);

  // --- cleanup
  const [orgB] = await db<{ id: number }[]>`SELECT id FROM organisers WHERE username = ${userB}`;
  check("delete A", (await send("DELETE", `/api/admin/organisers/${orgA.id}`, SUPER)).status === 200);
  check("delete B", (await send("DELETE", `/api/admin/organisers/${orgB.id}`, SUPER)).status === 200);
  check("A's event went with the account", (await get(`/api/org/events/${ev.id}/guests`, SUPER)).status === 404);
  const left = await db`SELECT 1 FROM password_resets WHERE organiser_id = ${orgA.id}`;
  check("A's reset links are gone too", left.length === 0);
  await send("PUT", "/api/admin/config", SUPER, before);
  await db.end();

  console.log(failures ? `\n${failures} FAILED` : "\nAll passed.");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
