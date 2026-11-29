CREATE TABLE IF NOT EXISTS guests (
  id             SERIAL PRIMARY KEY,
  code           TEXT UNIQUE NOT NULL,
  name           TEXT NOT NULL,
  phone          TEXT,
  seats          INTEGER NOT NULL DEFAULT 1 CHECK (seats > 0),
  side           TEXT,
  table_no       TEXT,
  checked_in_at  TIMESTAMPTZ,
  checked_in_by  TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS guests_name_idx ON guests (lower(name));
CREATE INDEX IF NOT EXISTS guests_phone_idx ON guests (phone);

CREATE TABLE IF NOT EXISTS settings (
  id          INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  couple      TEXT,
  event_date  TIMESTAMPTZ,
  venue       TEXT,
  dress_code  TEXT,
  note        TEXT
);

INSERT INTO settings (id, couple) VALUES (1, 'Bride & Groom') ON CONFLICT (id) DO NOTHING;

-- Couple photo (stored in the DB so no extra file storage service is needed)
ALTER TABLE settings ADD COLUMN IF NOT EXISTS photo BYTEA;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS photo_type TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS photo_version BIGINT;

-- Ushers: each gets a private scanner link (token) + PIN. Organiser can deactivate or reset them.
-- `version` is copied into the usher's session cookie; bumping it logs that usher out everywhere.
CREATE TABLE IF NOT EXISTS ushers (
  id             SERIAL PRIMARY KEY,
  token          TEXT UNIQUE NOT NULL,
  name           TEXT NOT NULL,
  phone          TEXT,
  pin            TEXT NOT NULL,
  active         BOOLEAN NOT NULL DEFAULT true,
  version        INTEGER NOT NULL DEFAULT 1,
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE guests ADD COLUMN IF NOT EXISTS checked_in_usher_id INTEGER REFERENCES ushers(id) ON DELETE SET NULL;

-- ============================================================================================
-- Events: one organiser login can run many events. Guests and ushers belong to exactly one event.
-- (The old single-row `settings` table is kept only so existing data can be moved over below.)
-- ============================================================================================
CREATE TABLE IF NOT EXISTS events (
  id             SERIAL PRIMARY KEY,
  -- Used in public photo URLs so event ids can't be enumerated
  public_id      TEXT UNIQUE NOT NULL DEFAULT substr(md5(random()::text || clock_timestamp()::text), 1, 16),
  name           TEXT NOT NULL,                     -- e.g. "Tunde & Bisi's Wedding"
  type           TEXT NOT NULL DEFAULT 'wedding',   -- see lib/eventTypes.ts
  hosts          TEXT,                              -- big title on the invite, e.g. "Tunde & Bisi"
  event_date     TIMESTAMPTZ,
  venue          TEXT,
  dress_code     TEXT,
  note           TEXT,
  photo          BYTEA,
  photo_type     TEXT,
  photo_version  BIGINT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE guests ADD COLUMN IF NOT EXISTS event_id INTEGER REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE guests ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE ushers ADD COLUMN IF NOT EXISTS event_id INTEGER REFERENCES events(id) ON DELETE CASCADE;

-- One-time move: if this database was used before events existed, turn the old settings row into
-- the first event and put every existing guest and usher into it.
DO $$
DECLARE new_id INTEGER;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM events) AND (
       EXISTS (SELECT 1 FROM guests) OR EXISTS (SELECT 1 FROM ushers)
       OR EXISTS (SELECT 1 FROM settings WHERE event_date IS NOT NULL OR coalesce(couple, 'Bride & Groom') <> 'Bride & Groom')
  ) THEN
    INSERT INTO events (name, type, hosts, event_date, venue, dress_code, note, photo, photo_type, photo_version)
    SELECT coalesce(nullif(couple, ''), 'My') || '''s Wedding', 'wedding', couple, event_date, venue, dress_code, note,
           photo, photo_type, photo_version
    FROM settings WHERE id = 1
    RETURNING id INTO new_id;
    IF new_id IS NULL THEN
      INSERT INTO events (name) VALUES ('My Wedding') RETURNING id INTO new_id;
    END IF;
    UPDATE guests SET event_id = new_id WHERE event_id IS NULL;
    UPDATE ushers SET event_id = new_id WHERE event_id IS NULL;
  END IF;
END $$;

ALTER TABLE guests ALTER COLUMN event_id SET NOT NULL;
ALTER TABLE ushers ALTER COLUMN event_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS guests_event_idx ON guests (event_id);
CREATE INDEX IF NOT EXISTS ushers_event_idx ON ushers (event_id);

-- Supabase exposes the public schema over its REST API. This app never uses that API (it connects
-- directly as the table owner, which bypasses RLS), so turn RLS on with no policies = REST sees nothing.
ALTER TABLE guests   ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ushers   ENABLE ROW LEVEL SECURITY;
ALTER TABLE events   ENABLE ROW LEVEL SECURITY;

-- ============================================================================================
-- Accounts (username + password, scrypt hash). Nobody signs up without a one-time invite link:
--  - invite from the SUPER ADMIN (event_id NULL)  -> role 'organiser': can create and own events
--  - invite from an organiser for one event        -> role 'helper': works on events they're added to
-- The super admin is NOT an account: it logs in at /admin with ADMIN_PASSWORD only.
-- `active` = false turns an account off; bumping `version` logs that account out everywhere.
-- ============================================================================================
CREATE TABLE IF NOT EXISTS organisers (
  id             SERIAL PRIMARY KEY,
  username       TEXT UNIQUE NOT NULL CHECK (username = lower(username)),
  email          TEXT,
  password_hash  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at  TIMESTAMPTZ
);
ALTER TABLE organisers ENABLE ROW LEVEL SECURITY;
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS role    TEXT    NOT NULL DEFAULT 'organiser';
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS active  BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
-- (An earlier version had a 'super' account role; the super admin is now ADMIN_PASSWORD only.)
ALTER TABLE organisers DROP CONSTRAINT IF EXISTS organisers_role_check;
UPDATE organisers SET role = 'organiser' WHERE role NOT IN ('organiser', 'helper');
ALTER TABLE organisers ADD CONSTRAINT organisers_role_check CHECK (role IN ('organiser', 'helper'));

CREATE TABLE IF NOT EXISTS invites (
  id          SERIAL PRIMARY KEY,
  token       TEXT UNIQUE NOT NULL,
  label       TEXT NOT NULL,                 -- who it's for, e.g. "Kemi - planner"
  created_by  INTEGER REFERENCES organisers(id) ON DELETE SET NULL,   -- NULL = super admin
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  used_by     INTEGER REFERENCES organisers(id) ON DELETE SET NULL,
  revoked_at  TIMESTAMPTZ
);
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS invite_id INTEGER REFERENCES invites(id) ON DELETE SET NULL;

-- Each event has one owner. Deleting an account deletes the events it owns (and their guests and ushers).
-- Events from before accounts existed have no owner until the super admin moves them to someone.
ALTER TABLE events ADD COLUMN IF NOT EXISTS organiser_id INTEGER REFERENCES organisers(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS events_organiser_idx ON events (organiser_id);

-- Helpers: extra accounts that may work on an event (guests, ushers, scanner, details).
-- Only the owner (or super admin) can delete the event or change its helpers.
ALTER TABLE invites ADD COLUMN IF NOT EXISTS event_id INTEGER REFERENCES events(id) ON DELETE CASCADE;
CREATE TABLE IF NOT EXISTS event_helpers (
  event_id      INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  organiser_id  INTEGER NOT NULL REFERENCES organisers(id) ON DELETE CASCADE,
  added_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, organiser_id)
);
CREATE INDEX IF NOT EXISTS event_helpers_organiser_idx ON event_helpers (organiser_id);
ALTER TABLE event_helpers ENABLE ROW LEVEL SECURITY;

-- ============================================================================================
-- Profile, open sign-up, limits, password reset by email, activity log, invite card design
-- ============================================================================================

-- Profile: shown in the app and on the super admin page. "Complete" = full name + email + phone.
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS full_name     TEXT;
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS phone         TEXT;
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS business_name TEXT;
-- Getting-started checklist on /dashboard; set when the organiser hides it.
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS guide_hidden_at TIMESTAMPTZ;
-- "Remind me later" on the finish-your-profile banner: hidden until the next login.
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS profile_reminder_hidden_at TIMESTAMPTZ;
-- Per-account limits; NULL = use the app-wide default in app_config.
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS max_events           INTEGER CHECK (max_events IS NULL OR max_events >= 0);
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS max_guests_per_event INTEGER CHECK (max_guests_per_event IS NULL OR max_guests_per_event >= 0);
CREATE INDEX IF NOT EXISTS organisers_email_idx ON organisers (lower(email));

-- App-wide settings the super admin changes at /admin (one row).
CREATE TABLE IF NOT EXISTS app_config (
  id                    INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  open_signup           BOOLEAN NOT NULL DEFAULT true,
  max_events            INTEGER NOT NULL DEFAULT 5    CHECK (max_events >= 0),
  max_guests_per_event  INTEGER NOT NULL DEFAULT 1000 CHECK (max_guests_per_event >= 0),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO app_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- Forgot password: one-time links sent by email. Only a SHA-256 of the token is stored.
CREATE TABLE IF NOT EXISTS password_resets (
  id            SERIAL PRIMARY KEY,
  organiser_id  INTEGER NOT NULL REFERENCES organisers(id) ON DELETE CASCADE,
  token_hash    TEXT UNIQUE NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL,
  used_at       TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS password_resets_organiser_idx ON password_resets (organiser_id);
ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY;

-- Activity log: who did what. Names are copied in so the log still reads well after deletes.
CREATE TABLE IF NOT EXISTS activity_log (
  id           BIGSERIAL PRIMARY KEY,
  at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_kind   TEXT NOT NULL CHECK (actor_kind IN ('super', 'organiser', 'usher', 'system')),
  actor_id     INTEGER,
  actor_name   TEXT NOT NULL,
  event_id     INTEGER REFERENCES events(id) ON DELETE SET NULL,
  event_name   TEXT,
  action       TEXT NOT NULL,
  detail       TEXT
);
CREATE INDEX IF NOT EXISTS activity_log_at_idx    ON activity_log (at DESC);
CREATE INDEX IF NOT EXISTS activity_log_event_idx ON activity_log (event_id, at DESC);
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Invite card design per event (see lib/cardDesign.ts). Empty = the classic ivory card.
ALTER TABLE events ADD COLUMN IF NOT EXISTS card_design JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ============================================================================================
-- Email verification, welcome tour, RSVP
-- ============================================================================================
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
-- Set when the welcome tour has been finished or skipped (it starts by itself until then).
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS tour_seen_at TIMESTAMPTZ;

-- One-time links that confirm an email address. Only a SHA-256 of the token is stored. `email` is the address
-- the link was sent to: if the account's email changed since, the link no longer verifies anything.
CREATE TABLE IF NOT EXISTS email_verifications (
  id            SERIAL PRIMARY KEY,
  organiser_id  INTEGER NOT NULL REFERENCES organisers(id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  token_hash    TEXT UNIQUE NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL,
  used_at       TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS email_verifications_organiser_idx ON email_verifications (organiser_id);
ALTER TABLE email_verifications ENABLE ROW LEVEL SECURITY;

-- RSVP: guests answer on their invite page (never a check-in). rsvp_count = people coming (<= seats).
ALTER TABLE events ADD COLUMN IF NOT EXISTS rsvp_enabled BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE guests ADD COLUMN IF NOT EXISTS rsvp_status TEXT;
ALTER TABLE guests DROP CONSTRAINT IF EXISTS guests_rsvp_status_check;
ALTER TABLE guests ADD CONSTRAINT guests_rsvp_status_check CHECK (rsvp_status IS NULL OR rsvp_status IN ('yes', 'no'));
ALTER TABLE guests ADD COLUMN IF NOT EXISTS rsvp_count INTEGER CHECK (rsvp_count IS NULL OR rsvp_count >= 0);
ALTER TABLE guests ADD COLUMN IF NOT EXISTS rsvp_note TEXT;
ALTER TABLE guests ADD COLUMN IF NOT EXISTS rsvp_at TIMESTAMPTZ;

-- ============================================================================================
-- Partial entry: an invite for several people can be used in parts (e.g. 1 now, 1 later) until every seat
-- has come in. `seats_in` = people already admitted on this invite (0..seats). `checked_in_at/by` stay the
-- FIRST arrival. Every admit is one row in `checkins` (who, how many, when), written in the same statement.
-- ============================================================================================
ALTER TABLE guests ADD COLUMN IF NOT EXISTS seats_in INTEGER NOT NULL DEFAULT 0;
-- Before this, one scan admitted the whole invite: copy that over (safe to re-run: new admits set both).
UPDATE guests SET seats_in = seats WHERE checked_in_at IS NOT NULL AND seats_in = 0;
ALTER TABLE guests DROP CONSTRAINT IF EXISTS guests_seats_in_check;
ALTER TABLE guests ADD CONSTRAINT guests_seats_in_check CHECK (seats_in >= 0 AND seats_in <= seats);

CREATE TABLE IF NOT EXISTS checkins (
  id          BIGSERIAL PRIMARY KEY,
  event_id    INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  guest_id    INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  people      INTEGER NOT NULL CHECK (people > 0),
  usher_id    INTEGER REFERENCES ushers(id) ON DELETE SET NULL,
  usher_name  TEXT NOT NULL,
  at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS checkins_event_idx ON checkins (event_id, at DESC);
CREATE INDEX IF NOT EXISTS checkins_guest_idx ON checkins (guest_id);
ALTER TABLE checkins ENABLE ROW LEVEL SECURITY;
INSERT INTO checkins (event_id, guest_id, people, usher_id, usher_name, at)
SELECT g.event_id, g.id, g.seats_in, g.checked_in_usher_id, coalesce(g.checked_in_by, 'unknown'), g.checked_in_at
FROM guests g
WHERE g.checked_in_at IS NOT NULL AND g.seats_in > 0 AND g.event_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM checkins c WHERE c.guest_id = g.id);

-- Welcome email sent once per account (set when it goes out).
ALTER TABLE organisers ADD COLUMN IF NOT EXISTS welcome_sent_at TIMESTAMPTZ;
-- Bulk email invites: when this guest's invite email last went out (so "email everyone" can skip them).
ALTER TABLE guests ADD COLUMN IF NOT EXISTS invite_emailed_at TIMESTAMPTZ;
-- Sent by hand (WhatsApp, or the phone share sheet): when the organiser last sent this guest their invite.
ALTER TABLE guests ADD COLUMN IF NOT EXISTS invite_shared_at TIMESTAMPTZ;
