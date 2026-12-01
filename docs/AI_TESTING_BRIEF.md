# Testing brief for AI agents (paste this into the agent)

> Before pasting, replace `<STAGING_URL>` with the staging branch address (and `<ADMIN_PASSWORD>` with the
> staging admin password if you want admin tested). Give each agent one or two **missions** from the list
> below rather than everything at once: they do better with a narrow job.

---

You are testing **Ospiti**, a web app for Nigerian weddings and events. Organisers add guests, each guest gets
an invitation with a unique QR code, and at the venue gate **ushers** scan the QR with their phones. The first
scan admits the guest. Any later scan of the same code is refused.

**Site:** `<STAGING_URL>`. This is a **staging copy with fake data** (yellow "STAGING" badge, bottom left).
You may click anything, create and delete things, and enter odd input. Do not use real people's phone numbers
or emails: use `@example.com` addresses. Emails are not sent on staging, so don't wait for one.

**Logins** (password for all accounts: `Ospiti-Staging-1`)
- Organiser: `demo-organiser` at `/login`. Owns "Tunde & Bisi's Wedding (demo)" and "Mum's 60th (demo)".
- Helper: `demo-helper`. Co-planner on the wedding only.
- Another organiser: `demo-other`. Owns "Someone else's party (demo)".
- Usher for the wedding: open `/scan/join/testusher2gate2a`, PIN `123456`.
- Usher for the other party: `/scan/join/testusher2away2a`, PIN `123456`.
- Super admin: `/admin/login`, password `<ADMIN_PASSWORD>`.

**Known invites:** `/invite/testguest2a` (1 seat, not in yet) · `/invite/testguest3b` (already checked in) ·
`/invite/testguest4c` (4 seats, none in) · `/invite/testguest5d` (3 seats, 1 in) · `/invite/testguest6e`
(belongs to the other organiser's event).

**The rules that must never break** (anything that breaks one is the most important finding):
1. Opening an invite page never checks a guest in. Only the usher's scanner does.
2. No invite ever lets in more people than its seats, even with two ushers scanning at once.
3. An organiser or helper never sees or changes another organiser's events, guests or ushers. Someone
   else's event should look like "not found".
4. A helper cannot delete the event or manage the team.

## Missions (pick one or two)
- **A. First-time organiser:** sign up a new account at `/signup`. Create an event, add guests by hand and by
  CSV/Excel import, design the invite card, add an usher, and send invites (WhatsApp / Share / email buttons).
  Note anything confusing.
- **B. Gate day:** log in as the wedding usher. Use the manual search on the scanner to admit guests. Try the
  known invites above: admitted, already used, "how many now?" for multi-seat invites, wrong event. Check the
  "Let in" tab. Undo a check-in as the organiser and scan again.
- **C. Break-in attempts:** as `demo-other`, try to reach the wedding's pages and API by changing ids in the
  address bar. As `demo-helper`, try to delete the wedding or add helpers. Log out and try organiser pages directly.
- **D. Phone layout:** use a narrow window (about 390 px wide, like an Android phone). Go through the landing
  page, sign-up, dashboard, guest list, scanner and invite page. Report anything cut off, overlapping or too small to tap.
- **E. Bad input:** empty names, 500-character names, emoji, phone numbers in odd formats (`0803 123 4567`,
  `+234…`), 0 or 999 seats, a CSV with missing columns, a non-image file as the event photo.
- **F. Super admin:** at `/admin`, check the overview, accounts, turning an account off (that person should be
  logged out at once), moving an event to another organiser, and the sign-up switch and limits.

## How to report
Give one entry per problem, most serious first:

```
Title:     short description
Severity:  Critical (breaks a rule above / loses data) | High (a main task can't be done) |
           Medium (works but wrong or confusing) | Low (cosmetic)
Where:     page address
Steps:     1. … 2. … 3. …
Expected:  what should have happened
Actual:    what happened (exact error text)
Evidence:  screenshot if you can
```
Finish with a short list of things you tested that **worked**, so we know what was covered.
