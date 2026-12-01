# Staging: a safe copy of Ospiti for testing

**Staging** is a second copy of the app with its own database full of fake data. Anyone (you, friends,
AI agents in a browser) can click everything, break things and sign up for nonsense accounts there. The live
site and real guests are never touched.

|  | Live (production) | Staging |
|---|---|---|
| Code | branch `main` | branch `staging` (or any other branch) |
| Address | `event-entry-one.vercel.app` | Vercel's branch address, e.g. `event-entry-one-git-staging-<you>.vercel.app` |
| Database | live Supabase project | a **second** Supabase project (free tier allows two) |
| Emails | sent (Gmail) | **not sent** (no Gmail settings on staging) |
| Label | none | yellow **STAGING · test data** badge on every page, hidden from Google |

QR codes and links made on staging always point at the staging address (see `lib/siteUrl.ts`), so a staging QR
can never admit anyone on the live site.

---

## One-time setup (about 20 minutes)

### 1. Make the staging database (Supabase)
1. supabase.com → **New project**. Name it `ospiti-staging`, same region as the live one. Save the database password.
2. In the new project click **Connect** → **Transaction pooler** (port 6543). Copy the URL and put the password in it.
3. On your laptop, add it to `.env` as a new line:
   `STAGING_DATABASE_URL=postgresql://postgres.xxxx:PASSWORD@aws-...pooler.supabase.com:6543/postgres`
4. Fill it with demo data: `npm run staging:seed`
   (This also creates the tables. It refuses to run on any database that already has data and isn't marked as staging, so it can't touch the live one.)

### 2. Point Vercel's preview copies at the staging database
**Do this first, it matters:** in Vercel → your project → **Settings → Environment Variables**, open each existing
variable and check which environments it applies to. If `DATABASE_URL` is ticked for **Preview**, every branch you
push today talks to the **live** database.

1. Edit `DATABASE_URL`: tick **Production only**.
2. **Add** `DATABASE_URL` again, tick **Preview only**, value = the staging URL from step 1.
3. Add for **Preview only**:
   - `SESSION_SECRET` = a different long random string (so live and staging logins never mix)
   - `ADMIN_PASSWORD` = a staging-only admin password (safe to give to testers; never reuse the live one)
4. Make sure `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `RESEND_API_KEY` are **Production only**, so testers can't send real emails.

### 3. Let testers open it without a Vercel login
Vercel puts a login wall on preview copies by default, and AI agents get stuck on it.
Vercel → **Settings → Deployment Protection** → **Vercel Authentication** → turn it **off**
(or choose the setting that protects production only). Staging holds only fake data and is hidden from search engines.

*Want it private instead?* Keep protection on and use **Protection Bypass for Automation** on the same page: it gives
a secret. Testers then open `https://<staging address>/?x-vercel-protection-bypass=<secret>&x-vercel-set-bypass-cookie=true` once.

### 4. Create the staging branch
```
git checkout -b staging
git push -u origin staging
```
Vercel builds it in a minute or two. Vercel → **Deployments** shows the address. Use the **branch** address
(contains `-git-staging-`). It stays the same on every push, unlike the per-deployment one.

---

## Everyday workflow

1. Make changes on a branch (or on `staging`) and push. Vercel builds a preview copy automatically.
2. Test it yourself on your phone, and hand it to AI testers with [AI_TESTING_BRIEF.md](AI_TESTING_BRIEF.md).
3. Happy? Merge into `main` (pull request on GitHub, or `git checkout main && git merge staging && git push`).
   Live deploys automatically.
4. Schema changed? Run the migration on **staging first** (`npm run staging:seed` applies it), then on live
   before merging (see README → Deploy).

### Resetting staging
- `npm run staging:seed` puts the demo accounts and events back as new and leaves anything testers made.
- `npm run staging:seed -- --fresh` wipes **all** staging data and starts again from the demo data.

### Demo logins (staging only)
| Who | Where | Login |
|---|---|---|
| Organiser | `/login` | `demo-organiser` / `Ospiti-Staging-1` (owns the wedding + a birthday) |
| Helper | `/login` | `demo-helper` / `Ospiti-Staging-1` (helper on the wedding only) |
| Other organiser | `/login` | `demo-other` / `Ospiti-Staging-1` (their event must stay invisible to the two above) |
| Usher (wedding) | `/scan/join/testusher2gate2a` | PIN `123456` |
| Usher (other event) | `/scan/join/testusher2away2a` | PIN `123456` |
| Super admin | `/admin/login` | the staging `ADMIN_PASSWORD` you set in Vercel (Preview) |

Known invites: `/invite/testguest2a` (1 seat, not in yet) · `testguest3b` (already in) · `testguest4c` (4 seats,
none in) · `testguest5d` (3 seats, 1 in) · `testguest6e` (another organiser's event → WRONG EVENT at the wedding gate).

### Good to know
- Supabase free projects **pause after a week with no use**. If staging says it can't reach the database,
  open the staging project in Supabase and click **Restore**.
- Running the app on your laptop against staging: put `APP_ENV=staging` and the staging URL as `DATABASE_URL`
  in a separate env, or just use the Vercel staging address.
