# CLAUDE.md — Ospiti (QR invitations & gate check-in)

## ▶ Where we stopped (read this first, keep it current)

_Last updated: 2026-11-27. Update this section at the end of every working session._

**Status:** the app is now **Ospiti** (`APP_NAME` in `lib/site.ts`). Built, tested and **pushed to `main` on 2026-11-27**
(Supabase migrated first; Gmail env vars set in Vercel by the owner): new landing page (photos from Pexels in
`public/landing/`), open sign-up with limits, login with username or email, forgot password by email (Resend),
profile + Settings (profile, security, appearance, account & limits, help), profile reminder banner,
getting-started checklist, "How this works" panels + `/dashboard/help` guides, invite card designer (theme, accent,
lettering, frame, wording) used by the card image, WhatsApp preview and invite page, activity log (per event on
the Team tab, everything on `/admin`), super admin sign-up switch + default and per-account limits.
Tests on a production build: `test:organisers` 96, `test:checkin` 50, `test:accounts` 82, all passing.
The local `.env` also holds `SUPABASE_DATABASE_URL` (live pooler) for running migrations: `DATABASE_URL=<that> npx tsx db/migrate.ts`.
The owner tested the previous version on a real phone and it worked.

**Already done for this version:** `npm run db:migrate` was run against Supabase (adds profile columns,
`app_config`, `password_resets`, `activity_log`, `events.card_design`), then push. Open sign-up is **on** by
default (5 events, 1,000 guests per event); switch it at `/admin` → Sign-up & limits. For reset emails add
`RESEND_API_KEY` + `EMAIL_FROM` in Vercel (needs a domain verified in Resend); without them the live forgot-password
page tells people to ask the app owner. Still to do on the live site from last time: invite the friend's account,
Move any old event worth keeping, then **Delete all events with no owner**.

**Who the app is for:** built first for one organiser (a friend of the owner, running a wedding); now open to other
organisers (open sign-up with limits, switchable to invite-only).

**Private notes:** `PROJECT_NOTES.local.md` in the project folder (gitignored) has the owner's fuller notes.

**Second batch (2026-11-27, after the first push):** email via Gmail SMTP (`GMAIL_USER` + `GMAIL_APP_PASSWORD`,
nodemailer) or Resend; email confirmation (`email_verifications`, `/verify-email/[token]`, blue banner, non-blocking);
welcome tour (`components/admin/Tour.tsx`, `data-tour` attributes, `organisers.tour_seen_at`, event tour per device);
RSVP on the invite page (`/api/rsvp/[code]`, guests.rsvp_*, `events.rsvp_enabled`, never checks in); `/privacy`
(NDPA 2023). The owner chose Gmail because Resend can't verify `event-entry-one.vercel.app` (live address).
Logo: the owner picked **C "Ring and code"** (gold ring around a QR corner). `components/Logo.tsx` draws it; all
files (SVG/PNG, light/dark/one-colour, lockup, app icon) are in `public/brand`, plus `app/favicon.ico`, `app/icon.png`,
`app/apple-icon.png`; regenerate with `python scripts/brand/make-brand.py` (see `scripts/brand/README.md`).

**Backlog (agreed ideas, not built yet), roughly in priority order:**
1. A custom domain (lets Resend send, nicer invite links). Changing SITE_URL after invites are sent breaks old QRs.
2. Bulk invites (email all / WhatsApp Business templates).
3. Next.js 16 upgrade (npm audit: postcss advisory inside next 15; build-time only).
4. Impersonation ("see what this organiser sees") — deliberately skipped; opening their events covers it.
5. Paid plans (Paystack / Flutterwave) if limits ever need to be sold; privacy policy + NDPA data deletion.

## What this project is

A web app for weddings and other events. **Organisers** (invite-only accounts) each manage their own **events**;
each event has its own guests, ushers, photo, scanner and **helpers** (co-planners). Each guest gets a unique QR
code (sent via WhatsApp). At the venue gate, ushers scan the QR with their phone. The **first** valid scan admits
the guest (they get a wristband); any later scan of the same QR is rejected and shows when it was used.
The app owner is the **super admin** at `/admin` and can see and manage everything.

Deployed on **Vercel** (free tier) with **Supabase** Postgres. Must work well on mobile phones (Android Chrome
especially) — organisers, ushers and guests are all on phones.

## Core rules (do not break these)

1. **Only the scanner can check someone in.** The guest invite page (`/invite/[code]`) must NEVER mark a guest as checked in.
2. **One-scan-only is enforced in the database, atomically.** Check-in is a single conditional update, never "read then write":
   ```sql
   UPDATE guests SET checked_in_at = now(), checked_in_by = $2
   WHERE code = $1 AND event_id = $3 AND checked_in_at IS NULL
   RETURNING *;
   ```
   1 row → ADMIT · 0 rows → code exists in this event → ALREADY USED (time + usher) · other event → WRONG EVENT · else INVALID.
   Must stay correct when several ushers scan at the same time (tested with a 20-way race).
3. **Codes and tokens are unguessable** (`nanoid`, look-alike-free alphabet in `lib/codes.ts`). Never sequential IDs in URLs or QRs.
4. **Tenant isolation:** an organiser/helper must never see or change another organiser's events, guests, ushers
   or invites. **Every organiser route uses `requireEvent` / `requireRowOf` / `pageEvent` from `lib/auth.ts`**
   (never a bare `getEvent(id)`); someone else's event answers **404**, never 403 or data.
5. **All auth and check-in logic runs server-side.** Sessions are re-checked against the DB on every request.

## Tech stack

- Next.js 15 (App Router) + TypeScript (strict), Tailwind CSS v4
- Postgres (Supabase transaction pooler, port 6543) via `postgres` (plain SQL, no ORM); schema in `db/schema.sql`
- `qrcode`, `html5-qrcode`, `nanoid`, `zod`, `papaparse` + `read-excel-file`, `jose` (cookie JWT),
  Node `crypto.scrypt` for passwords, `next/og` for invite cards / WhatsApp previews (`jpeg-js`, `pngjs`)
- Dev machine is Windows: keep npm scripts cross-platform

## Environment variables

```
DATABASE_URL=postgres://...   # Supabase transaction pooler
ADMIN_PASSWORD=...            # super admin login at /admin (no username). Changing it logs the super admin out.
SESSION_SECRET=...            # 32+ random chars for signing cookies
SITE_URL=...                  # optional, custom domain only; else VERCEL_PROJECT_PRODUCTION_URL (lib/siteUrl.ts)
NEXT_PUBLIC_EVENT_TIMEZONE=   # optional, default Africa/Lagos
RESEND_API_KEY=               # optional: forgot-password emails (lib/email.ts); dev without it prints emails to the terminal
EMAIL_FROM=                   # optional: "Ospiti <hello@verified-domain>"
```
Never commit `.env`. `.env.example` lists every key. `NEXT_PUBLIC_SITE_URL` is legacy (still honoured, not needed).

## Who logs in where

| Who | Login | Area | Session role |
|---|---|---|---|
| Super admin (app owner) | `/admin/login`, `ADMIN_PASSWORD` only | `/admin`, `/api/admin/*`; may open any event page under `/dashboard/events/[id]` | `super` |
| Organiser | `/login` username or email + password; sign up at `/signup` (open sign-up) or via invite from super admin | `/dashboard`, `/api/org/*` | `organiser` (account role `organiser`) |
| Helper | same `/login`; sign up via an event's helper invite (or join with an existing account) | events they were added to | `organiser` (account role `helper`) |
| Usher | `/scan/join/<token>` + 6-digit PIN | `/scan` for one event | `usher` |

- `middleware.ts` checks the cookie kind per area (signature only); `getActiveSession()` re-checks the DB:
  account active + `version` matches (turn off / password reset = instant logout), usher active + version,
  super admin cookie holds a fingerprint of `ADMIN_PASSWORD`.
- Event access levels (`eventAccess` in `lib/auth.ts`): `super` and `owner` can do everything; `helper` can
  manage guests, ushers, details, photo and scanner but **not** delete the event or change helpers
  (`requireEvent(id, "manage")`). Helper accounts can't create events until the super admin clicks **Make organiser**.
- Invites (`invites` table): one-time, expire, cancellable. `event_id NULL` = organiser sign-up (super admin);
  `event_id` set = helper for that event. Claimed with a conditional UPDATE inside a transaction.

## Data model (db/schema.sql is the source of truth; idempotent, `npm run db:migrate`)

- `events` (id, public_id, organiser_id → owner, name, type, hosts, event_date, venue, dress_code, note, photo…)
- `guests` (id, event_id, code unique, name, phone, email, seats, side, table_no, checked_in_at, checked_in_by, checked_in_usher_id)
- `ushers` (id, event_id, token, name, phone, pin, active, version, last_login_at)
- `organisers` = accounts (id, username lowercase unique, email (one account per email, case-insensitive), password_hash scrypt,
  role organiser|helper, active, version, invite_id, last_login_at, full_name, phone, business_name, guide_hidden_at,
  profile_reminder_hidden_at, max_events / max_guests_per_event (NULL = app default))
- `app_config` (one row): open_signup, default max_events, max_guests_per_event. Limits are checked in the create-event,
  add-guest and import routes (`lib/config.ts`); the event OWNER's limit applies to helpers' additions too.
- `password_resets` (token SHA-256 only, 60 min, one use, conditional UPDATE) · `activity_log` (actor + event names copied
  in; `lib/activity.ts`, writes never fail the action) · `events.card_design` JSONB (`lib/cardDesign.ts`, read with `readDesign`)
- `event_helpers` (event_id, organiser_id)
- `invites` (id, token, label, created_by, event_id, expires_at, used_at, used_by, revoked_at)
- `settings`: legacy single row, only used to migrate very old data into `events`
- Deleting an account deletes the events it owns (cascade → guests, ushers, helper rows, invites).
- RLS is enabled on every table with no policies, so Supabase's REST API exposes nothing; the app connects as owner.

## Pages & routes

- `/` landing (no data; photos in `public/landing`, credits `lib/landingPhotos.ts`). App name = `APP_NAME` in `lib/site.ts`.
- `/login`, `/signup` (open sign-up, honours `app_config.open_signup`), `/signup/[token]` (organiser or helper invite;
  logged-in accounts can "Join as …"), `/forgot-password`, `/reset-password/[token]`, `/admin/login`. Shared layout `components/AuthShell.tsx`.
- `/dashboard/settings?tab=profile|security|appearance|account|help`, `/dashboard/help` (guides in `lib/guides.ts`, also shown
  per screen by `components/admin/HowTo.tsx`), `/dashboard/events/[id]/card` (designer). `app/dashboard/layout.tsx` loads the
  account for the header menu + profile reminder (`AccountContext`). `/dashboard/account` redirects to settings.
- `/admin` super admin: overview numbers, organiser invite links, accounts (turn off/on, make organiser/helper,
  reset password, delete), all events (open, move to another organiser, delete, delete all with no owner).
- `/dashboard` an account's events (owned + helping); `/dashboard/events/new` (organisers only);
  `/dashboard/events/[id]` guests (stats, search, add, Excel/CSV import with preview, WhatsApp/email invite,
  QR/card download, undo check-in, delete one / selected / all, CSV export); `/[id]/ushers`; `/[id]/team` (owner, helpers, helper invite
  links); `/[id]/details` (edit, photo, delete by typing DELETE); `/dashboard/account` (password, email).
- `/invite/[code]` public read-only invite + big QR + Open Graph preview. Never checks in.
- `/scan` full-screen camera scanner + manual search, locked to one event; results: ADMIT / ALREADY USED / WRONG EVENT / INVALID.
- APIs: `/api/auth/{login,admin,signup,join,usher,logout}`, `/api/org/...` (events, guests, ushers, team,
  invites, account), `/api/admin/...` (invites, organisers, events move), `/api/checkin`, `/api/guests/search`,
  `/api/headcount`, `/api/qr/[code]`, `/api/card/[code]`, `/api/og/[code]`, `/api/photo/[publicId]`.
- Rate limits (in-memory per IP): logins, sign-up, check-in, forgot password (5/15 min), reset, password change, RSVP (30/15 min).
- `/api/rsvp/[code]` is public (the unguessable code is the key) and only ever writes rsvp_* columns: rule 1 still holds.
- New APIs: `/api/auth/{forgot,reset}`, `/api/org/account` (PATCH profile), `/api/org/account/{password,prefs}`,
  `/api/org/events/[id]/card` (GET preview image with `?d=<design json>`, PUT save), `/api/admin/config`.
- **Don't name API paths with words ad blockers block** (`stats`, `analytics`, `track`, `metrics`, `pixel`,
  `beacon`): blocked requests look like "Can't reach the server". The headcount route was renamed from
  `/api/stats` for this reason; the organiser guest page counts from its single guest-list request.

## UI / design
- Mobile-first, big tap targets; scanner result screens fill the screen with strong colours.
- Elegant invite page (Playfair Display); clean practical organiser screens.
- Wording from the event `type` (`lib/eventTypes.ts`).
- Light/dark theme via CSS variables in `app/globals.css` + `data-theme` on `<html>`; use `bg-surface`, `text-ink`,
  `text-on-ink`, never hard-coded white/black outside the scanner. Cards on phones, tables from `md`.
- Client components get the public site address from `useSiteUrl()` (`components/SiteUrl.tsx`), never from env.

## Nigerian phone numbers
Normalise for `wa.me`: strip spaces/dashes/`+`; `0XXXXXXXXXX` (11 digits) → `234XXXXXXXXXX`; leave `234...` as is.

## Testing
- Start the app (`npm run build && npm start` is more reliable than `npm run dev` for test runs), then
  `npm run test:organisers`, `npm run test:checkin` and `npm run test:accounts` (restart the server between them).
  Local DB: Docker container `wedding-pg` on port 5433 (`docker start wedding-pg`). On Windows a stopped `npm start`
  can leave `next start` holding port 3000; stop that node process before restarting. Both log in as super admin with `ADMIN_PASSWORD` from
  `.env`, create throwaway `zz-…` accounts/events, and clean up. Restart the server between repeated runs
  (login/sign-up rate limits).
- Don't run `npm run build` while `npm run dev` is running (they share `.next` and corrupt each other).
- Still manual: QR scanning from a screenshot and from print; Android Chrome + iOS Safari camera permission.

## Deployment
- Run `npm run db:migrate` against Supabase **before** pushing code that needs new columns/tables
  (PowerShell: `$env:DATABASE_URL="<pooler url>"; npm run db:migrate`).
- Push to GitHub `main` → Vercel deploys automatically.
- Before an event: rehearsal with 2–3 phones, export CSV backup, ushers log in beforehand, mobile data / MiFi.

## Working with the owner
- When the data model changes, old test data (events/guests from earlier versions) should be cleaned up or a
  clean-up tool provided; don't leave it lying around. Ask before deleting anything on the live database.
- The owner reviews on a phone; check every new screen works on a narrow screen.

## Coding conventions
- TypeScript strict. Validate all inputs with zod. Plain-English error messages (no stack traces on screen).
- Server-only code in route handlers / server components; never expose `DATABASE_URL` or secrets to the client.
- Small components; client components only for interactive parts.
- Keep `README.md` (setup + how to use), `.env.example`, and the **Where we stopped** section above current.
