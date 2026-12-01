# Ospiti: QR invitations & gate check-in

Create an event (wedding, birthday, burial, conference…), add guests, and send each one a personal invite link with a
QR code on WhatsApp or email. At the gate, ushers scan the QR with their phones. The **first** scan admits the guest;
any later scan shows **ALREADY USED** with the time and the usher who scanned it. A QR from a different event shows
**WRONG EVENT**.

Works on phones, tablets and laptops, in light or dark mode (toggle in the top bar, or Settings → Appearance; it
follows the device setting until you pick one). Add `?theme=light` or `?theme=dark` to any address to force one for
that page view (handy for screenshots).

| Page | Who | What |
|---|---|---|
| `/` | Anyone | Landing page: what it does, live card preview, how it works, questions, sign up / log in |
| `/login` | Organisers & helpers | Username **or email** + password, "Forgot password?" |
| `/signup` | Anyone (while open sign-up is on) | Create an organiser account: full name, email, username, password |
| `/signup/<link>` | Invited person | One-time invite link: choose username, email, password (or "Join as …" if already logged in) |
| `/forgot-password`, `/reset-password/<link>` | Organisers & helpers | Email a one-time reset link (1 hour), then choose a new password |
| `/verify-email/<link>` | Organisers & helpers | Confirms the account's email (link sent at sign-up and when the email changes) |
| `/privacy` | Anyone | Privacy policy (NDPA 2023) |
| `/dashboard` | Organiser / helper | Getting-started checklist, your events (owned, and ones you help with), events used of your limit |
| `/dashboard/events/new` | Organiser | Create an event: kind, name, title on invite, date, venue, dress code, note |
| `/dashboard/events/<id>` | Owner / helper | **Guests**: stats, add, Excel/CSV/PDF import, send invites (bulk email, WhatsApp queue, share to any app), QR/card download, undo, delete (one, selected or all), CSV export |
| `/dashboard/events/<id>/card` | Owner / helper | **Invite card** design: colours, lettering, frame, wording, live preview + the real image |
| `/dashboard/events/<id>/ushers` | Owner / helper | Ushers: personal link + PIN, turn off / reset, who admitted how many |
| `/dashboard/events/<id>/team` | Owner (helpers can view) | Invite helpers with a one-time link, remove helpers, the event's activity log |
| `/dashboard/events/<id>/details` | Owner / helper | Edit the event, upload the photo; owner can delete the event |
| `/dashboard/settings` | Organiser / helper | Profile, password & security, appearance, account & limits, help (`/dashboard/account` redirects here) |
| `/dashboard/help` | Organiser / helper | Step-by-step guides for every task |
| `/admin` | **Super admin** (`ADMIN_PASSWORD`) | Whole-app numbers, sign-up switch + limits, invite links, all accounts, all events, activity log. Not linked anywhere |
| `/invite/<code>` | Guest | Personal invite + QR + RSVP (Coming / Not coming, how many, a message). Never checks anyone in |
| `/scan/join/<link>` | Usher | Personal scanner link: enter PIN, then scan |
| `/scan` | Usher (or organiser / helper via the **Scanner** tab) | Camera scanner + manual search, locked to one event |

## Run locally

Needs Node 20+ and a Postgres database (local Docker works):

```bash
docker run -d --name wedding-pg -e POSTGRES_PASSWORD=wedding -e POSTGRES_DB=wedding -p 5433:5432 postgres:16-alpine
cp .env.example .env        # then fill in values (see below)
npm install
npm run db:migrate          # create / update tables (safe to run again)
npm run db:seed             # optional: a sample event with 5 fake guests
npm run dev                 # http://localhost:3000
npm run test:checkin        # with the server running: ~50 end-to-end checks (double-scan, 20-way race, ushers)
npm run test:organisers     # ~96 checks: organisers can't see each other's data, helpers, super admin tools
npm run test:accounts       # ~82 checks: open sign-up, login by email, profile, password change + reset,
                            # limits, card design, activity log, RSVP, email confirmation, tour, privacy
                            # (also needs DATABASE_URL to plant reset / confirm links)
                            # (all log in as super admin with ADMIN_PASSWORD from .env and clean up after;
                            #  restart the server between suites because of the login / sign-up rate limits)
```

The phone camera only works on `https://` or `localhost`. To test the scanner on a real phone, deploy to Vercel
(easiest) or use a tunnel such as `npx localtunnel --port 3000`.

### Why invite links don't open on phones locally

Invite links and QR codes use the site's public address. On your computer that is `http://localhost:3000`, which
only exists on that computer, so phones can't open it and WhatsApp can't show a preview. The organiser pages show
a yellow note when this is the case. Once deployed on Vercel, the live `https://<project>.vercel.app` address is
used automatically; nothing to set.

## Environment variables

| Key | Example | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://…` | Supabase / Neon connection string (see Deploy) |
| `ADMIN_PASSWORD` | long passphrase | **Super admin** login at `/admin` (no username). Changing it logs the super admin out |
| `SESSION_SECRET` | 64 random hex chars | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `SITE_URL` | `https://tundebisi.com` | Optional, **only for a custom domain**. Otherwise Vercel's address is used automatically. It goes inside every QR and link, so don't change it after sending invites |
| `NEXT_PUBLIC_EVENT_TIMEZONE` | `Africa/Lagos` | Optional, default `Africa/Lagos` |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | `you@gmail.com`, `abcd efgh ijkl mnop` | Optional. Account emails (reset, confirm email) from your Gmail. See "Email" below |
| `RESEND_API_KEY` | `re_…` | Optional alternative to Gmail. Needs a domain you own, verified in Resend (`*.vercel.app` can't be verified) |
| `EMAIL_FROM` | `Ospiti <hello@yourdomain.com>` | Required with Resend; optional with Gmail |
| `CONTACT_EMAIL` | `you@gmail.com` | Optional. Shown on the privacy policy (defaults to `GMAIL_USER`) |

You don't need `NEXT_PUBLIC_SITE_URL` any more (an old value still works, and a leftover `localhost` value is
ignored on Vercel). Ushers don't use an env variable: each one gets a personal link + PIN from the **Ushers** tab.

## Deploy (Vercel + Supabase, both free)

1. **Supabase**: create a project at supabase.com (pick a region close to Nigeria, e.g. *eu-west* / London).
   Save the database password it shows you.
2. In Supabase click **Connect** → **Connection string** → **Transaction pooler** (port `6543`). Copy it and put
   your database password in it. Use this pooler URL (not "Direct connection", which Vercel can't reach over IPv4).
3. Create the tables once from your computer:
   `DATABASE_URL="<supabase pooler url>" npm run db:migrate`
   (PowerShell: `$env:DATABASE_URL="<url>"; npm run db:migrate`)
4. Push this repo to GitHub → **Import** it in Vercel. Pick the final project name first, because that is the
   address in every invite (e.g. `tunde-bisi-wedding` → `https://tunde-bisi-wedding.vercel.app`).
5. In Vercel → Settings → Environment Variables, add `DATABASE_URL`, `ADMIN_PASSWORD` and `SESSION_SECRET`
   (and `RESEND_API_KEY` + `EMAIL_FROM` for password-reset emails; without them the live site tells people to ask
   the app owner, who resets passwords by hand at `/admin`).
6. Deploy. Open `/admin`, log in with `ADMIN_PASSWORD`, create an **invite link** for each organiser and send it
   on WhatsApp. They choose a username and password, then **New event** → add guests → **Ushers** → send each
   usher their link. Events made before accounts existed have no owner: **Move** them to an organiser in `/admin`.

The schema turns on Row Level Security for every table. That blocks Supabase's public REST API from reading the data;
the app itself connects directly as the database owner and is not affected. Never put the database URL or
`SUPABASE_SERVICE_ROLE_KEY` in client code. This app doesn't need any Supabase API keys.

Neon works the same way: use its **pooled** connection string as `DATABASE_URL`.

## Staging (safe test copy for people and AI testers)

Every branch other than `main` deploys on Vercel as a **preview** copy. Point Preview at a second Supabase
project and you get a staging site with fake data, fixed demo logins and a yellow STAGING badge.
Setup and everyday workflow: [docs/STAGING.md](docs/STAGING.md). Brief to paste into AI browser agents:
[docs/AI_TESTING_BRIEF.md](docs/AI_TESTING_BRIEF.md). Reset the demo data with `npm run staging:seed`
(`-- --fresh` wipes staging first).

## Events

- One organiser login runs any number of events. Each event has its own guests, ushers, photo, stats and scanner.
- The **kind of event** sets the wording: "The wedding of…", "Celebrating the life of…", "You're invited to…".
- **Event name** is for you and your ushers; the **title** (couple / celebrant / event title) is what guests see.
- **Delete** an event from its card on the events list, or from its **Details** tab. You type `DELETE` to
  confirm; it removes all its guests and ushers.
- Databases from before events existed are upgraded automatically by `npm run db:migrate`: the old event details
  become the first event and all existing guests and ushers are moved into it.

## Guests

- Add one at a time or **import Excel (.xlsx), CSV or PDF** with a header row: `name, phone, email, seats, side, table_no`
  (only `name` is required; `full name`, `phone number`, `table`, `group` are also understood; a template is at
  `/guest-list-template.csv`). You see a preview and any problems before anything is saved; ✕ removes a row. Excel phone
  numbers that lost their leading 0 are fixed automatically.
- **PDF** lists are read in the browser with pdf.js (`lib/pdfGuests.ts`), best effort: a heading row sets the columns,
  otherwise each line is one guest (a phone number / email on the line is picked out). Scans and photos have no text
  and get a clear message.
- **Send invites…** (Guests tab): **email** everyone with an address (server sends 10 per request, the page loops with a
  progress bar; capped at ~450 a day on Gmail; replies go to the event owner), or a **WhatsApp queue**: one tap opens the
  next guest's chat with the message ready, and coming back moves on to the next guest. No free API sends WhatsApp
  messages automatically; that needs the WhatsApp Business API (Meta verification, templates, paid per message).
- Per guest: **WhatsApp**, **Email** (your own mail app), **Share…** (the phone's share menu with the card image, for
  Instagram, Telegram, SMS…; the message is copied to paste), **Copy link**. Sent guests get a tick
  (`invite_emailed_at` / `invite_shared_at`).
- **Delete guests:** one at a time (**Delete** on the guest), or **Select guests to delete** → tick them →
  **Delete N**, or **Delete all guests…** (type DELETE). Deleted guests' QR codes stop working.
- **Export CSV backup** includes every guest's code, link, email, people in and check-in status.

## Ushers

Each usher gets a **private scanner link and a 6-digit PIN** for **one event**, made on that event's **Ushers** tab.
The WhatsApp message contains both. The usher opens the link, types the PIN, allows the camera and starts scanning.

- Ushers can only see and admit guests of their own event.
- Every check-in records which usher did it. The Ushers page shows "Admitted N guests" and when they last logged in.
- **Turn off**: that phone stops scanning straight away (checked on every request, not just at login).
  Turning them back on means they log in again with the same link + PIN.
- **New link & PIN**: use it if a link was forwarded to someone else. The old link dies and the phone is logged out.
- **Delete**: removes the usher. Guests they already admitted stay checked in.
- The organiser can scan too, from the event's **Scanner** tab (e.g. as a backup at the gate).

## Organisers, helpers and the super admin

Many organisers can use the app. Each logs in at `/login` with their own **username and password** and only
ever sees **their own** events (another organiser's event is simply "not found").

- **Super admin (the app owner)** logs in at `/admin` with `ADMIN_PASSWORD`, no username. It isn't linked from
  the site. From there:
  - **Overview:** organisers, helpers, events, guests, check-ins (and the last 7 days) across the whole app.
  - **Sign-up & limits:** switch open sign-up (the landing page's **Sign up**) on or off, and set the default
    limits: events per organiser (5) and guests per event (1,000). **Limits…** on an account overrides them for
    that person.
  - **Invite links:** one-time sign-up links that work even while open sign-up is off. Each link makes one
    account, expires after 1 / 7 / 30 days, and can be cancelled. Share it on WhatsApp or copy it.
  - **Organisers & helpers:** events owned, events helping on, last login. **Turn off** (logged out at once),
    **Make organiser / Make helper**, **Reset password** (temporary password shown once, to send them),
    **Delete** (type DELETE; removes the events they own too). Cards show full name, email and phone.
  - **All events:** open any event to check on it or help, **Move** it to another organiser, or **Delete** it.
    Old events with no owner can be cleared in one go with **Delete all events with no owner** (type DELETE).
  - **Activity:** the latest 150 actions across the app (sign-ups, deletions, undone check-ins, moves, resets,
    limit changes). Each event's **Team** tab shows that event's own log.
- **Organisers** sign up on `/signup` (or from an invite link), then log in any time with username or email.
  **Settings** holds the profile (full name, email, phone, business name), password, appearance and limits.
  Until the profile is complete a banner reminds them; **Not now** hides it until their next login. A new password
  logs out their other devices. New accounts see a **getting-started checklist** that ticks itself off; every
  screen has a short "How this works" panel and `/dashboard/help` has all the guides.
- **Helpers** (co-planners): on an event's **Team** tab the owner makes a one-time helper link. The helper signs
  up (or, with an existing account, logs in and taps **Join**). Helpers can manage guests, ushers, details and the
  scanner for that event, but can't delete it or change the team. A helper account can't create its own events
  unless the super admin clicks **Make organiser**. The owner can **Remove** a helper at any time.
- **Forgot password:** `/forgot-password` emails a one-time link (valid 60 minutes, max 3 per 15 minutes per
  account) when Resend is set up; the answer is the same whether or not the account exists. Using the link logs
  out every other device. Without Resend the super admin uses **Reset password**. One email per account.

## Email (password reset and confirming emails)

Account emails go through Gmail or Resend, whichever is set up (Gmail first). With neither, the live site tells
people to ask the app owner (who resets passwords at `/admin`), and doesn't ask anyone to confirm their email; on
your computer the emails are printed in the terminal instead.

**Gmail (no domain needed):**
1. On the Google account you'll send from, turn on 2-Step Verification (myaccount.google.com → Security).
2. Security → 2-Step Verification → **App passwords** → create one called "Ospiti". Copy the 16 letters.
3. In Vercel → Settings → Environment Variables add `GMAIL_USER` (the address) and `GMAIL_APP_PASSWORD` (the 16
   letters), then redeploy. Emails then come from "Ospiti <that address>". Gmail allows about 500 a day.

**Resend** needs a domain you own (e.g. `ospiti.com.ng`), verified with DNS records in Resend. A `*.vercel.app`
address can't be verified, because only Vercel controls its DNS.

**Confirming emails:** a confirm link (48 hours, one use) is sent at sign-up and whenever someone changes their
email. Until it's used, a blue banner offers **Resend email**; Settings → Profile shows the status, and `/admin`
marks unconfirmed emails. Unconfirmed accounts keep working.

## RSVP

Each invite page asks **Will you be there?** (Yes / Sorry, I can't, how many of the invite's seats, and a short
message). Answers can be changed until the guest is checked in. The organiser sees **RSVP: Coming N (people) · Not
coming · No reply** above the guest list (tap one to filter), an RSVP pill on each guest, and the answers in the CSV
export. Turn RSVP off per event under **Details** ("Ask guests to RSVP"). Answering never checks anyone in.

## Welcome tour and help

The first time an account opens **Your events**, a short spotlight tour shows the menu, getting-started steps, New
event, the events list and Help. The first time an event is opened on a device, a second tour shows its tabs,
adding guests, RSVPs, sending invites, the card, ushers and the scanner. Take either again from the menu (**Take the
tour**), Settings → Help & guides, or the Help page.

## Invite card design

Each event has a card design (Invite card tab): 7 colour themes (or any accent colour), 4 letterings (Playfair,
Cormorant, Great Vibes script, Montserrat), thin / double / no frame, the line above the title, the greeting
("Dear …"), an optional line of your own, and whether to show the event photo. The same design drives the card
image (`/api/card/<code>`), the WhatsApp preview (`/api/og/<code>`) and the invite page. The classic design keeps
following the guest's light / dark setting; a custom design uses its own colours. Definitions: `lib/cardDesign.ts`;
image: `lib/cardImage.tsx`; in-page preview: `components/InviteCardFace.tsx`.

## Landing page photos

`public/landing/couple-hero.jpg` (the big photo at the top, also on the login page) is the owner's own family photo
(their sister's wedding). The other `public/landing/*.jpg` are free photos from Pexels (credited in the
footer, list in `lib/landingPhotos.ts`). Replace any of them with your own photo under the same file name.

## Event-day checklist

- [ ] Invite links start with the live https address, and a test invite opens on a phone and shows a preview on WhatsApp.
- [ ] Rehearsal a few days before: 2–3 phones scanning at the same time, from screenshots and printed cards.
- [ ] Every usher has opened their link and logged in **before** guests arrive (Ushers page shows "Logged in …").
- [ ] Undo any rehearsal check-ins (or delete test guests).
- [ ] **Export CSV backup** the morning of the event and keep it on the organiser's phone.
- [ ] Ushers have mobile data / MiFi and charged power banks.
- [ ] Use the **Search** tab for guests with dead phones, and the **Let in** tab (view only) to see who has come in.

## How "one scan only" works (and invites for several people)

Each invite has `seats` and `seats_in` (people already admitted). Check-in is a single conditional SQL statement
(`lib/guests.ts → checkIn`) that adds the people entering and writes the matching `checkins` row together:

```sql
WITH g AS (
  UPDATE guests SET seats_in = seats_in + $n, checked_in_at = coalesce(checked_in_at, now()), ...
  WHERE code = $code AND event_id = $event AND seats_in + $n <= seats
  RETURNING ...
) INSERT INTO checkins (...) SELECT ... FROM g ...
```

- 1-seat invite: one scan admits; any later scan is ALREADY USED.
- Several seats: a scan answers **HOW MANY NOW?** (nothing written); the usher taps how many are at the gate and only
  then is the update run. The same QR lets the rest in later, never more than `seats` in total.

Postgres row locking means the total can never go over the seats, even with several gates scanning the same code at
once. `npm run test:checkin` fires 20 parallel scans at a 1-seat invite (exactly one ADMIT) and 20 parallel
1-person scans at a 5-seat invite (exactly five).

## Renaming the app, logo

The product name is one constant: `APP_NAME` in `lib/site.ts`. The logo ("Ring and code") is drawn in
`components/Logo.tsx`; every logo file (SVG / PNG, light and dark, app icon, favicon) is in `public/brand`, made by
`python scripts/brand/make-brand.py` (details in `scripts/brand/README.md`).

## Roadmap

Done: events, per-event ushers with personal links, guest emails, Excel/CSV/PDF import, bulk email + WhatsApp queue, partial entry, landing page, light/dark mode,
organiser accounts (open sign-up or invite), helpers per event, super admin console, forgot password by email,
profile + settings, activity log, limits per organiser, invite card design, getting-started guide and help.

| Area | Now | Next |
|---|---|---|
| Email | Welcome + confirm email, password reset, bulk invites (Gmail or Resend) | Own domain for Resend |
| Event rules | Seats per guest, arriving together or separately | Check-in opening/closing times, re-entry allowed or not |
| Invites | Bulk email, WhatsApp queue, share to any app | WhatsApp Business API templates, delivery status |
| Money | Free | Ticket sales (Paystack / Flutterwave), plans by guest count |
| Privacy | — | Privacy policy, data deletion after the event (NDPA compliance) |

The core rule stays the same: **only the usher scanner checks people in, and no invite ever admits more people than its
seats: enforced by a single atomic SQL update.**
