import "server-only";
import { createHash } from "node:crypto";
import { customAlphabet } from "nanoid";
import { CODE_ALPHABET } from "./codes";
import { sql } from "./db";
import { brandedEmail, emailConfigured, sendEmail } from "./email";
import { APP_NAME } from "./site";
import { siteUrl } from "./siteUrl";

/** Confirm-your-email links: 32 unguessable chars, only a SHA-256 stored, valid 48 hours, one use. */
const newToken = customAlphabet(CODE_ALPHABET, 32);
const TOKEN_RE = new RegExp(`^[${CODE_ALPHABET}]{32}$`);
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
export const VERIFY_HOURS = 48;

export function isVerifyTokenShape(t: string): boolean {
  return TOKEN_RE.test(t);
}

/** Links sent to this account recently (to stop "resend" being used to flood an inbox). */
export async function recentVerifications(organiserId: number, minutes: number): Promise<number> {
  const [r] = await sql<{ n: number }[]>`
    SELECT count(*)::int AS n FROM email_verifications
    WHERE organiser_id = ${organiserId} AND created_at > now() - make_interval(mins => ${minutes})`;
  return r?.n ?? 0;
}

type Account = { id: number; username: string; full_name: string | null; email: string | null; role?: "organiser" | "helper" };

/**
 * Emails a fresh confirm link to the account's current address. Returns whether an email went out.
 * Does nothing when email isn't set up on a live site (the app then simply doesn't ask for verification).
 * `welcome`: the first email after sign-up. Same confirm button, but it greets the new account and lists the
 * first steps; `organisers.welcome_sent_at` is set so it only ever goes out once.
 */
export async function sendVerification(o: Account, opts: { welcome?: boolean } = {}) {
  if (!o.email) return { sent: false };
  if (!emailConfigured() && process.env.NODE_ENV === "production") return { sent: false };
  const token = newToken();
  await sql`
    INSERT INTO email_verifications (organiser_id, email, token_hash, expires_at)
    VALUES (${o.id}, ${o.email.toLowerCase()}, ${hash(token)}, now() + make_interval(hours => ${VERIFY_HOURS}))`;
  const name = o.full_name?.trim() || o.username;
  if (opts.welcome) {
    const helper = o.role === "helper";
    const { html, text } = brandedEmail({
      heading: `Welcome to ${APP_NAME}`,
      paragraphs: [
        `Hi ${name}, thank you for joining ${APP_NAME}. Your username is "${o.username}".`,
        ...(helper
          ? [
              "You've been added as a helper on an event. Log in to see it: you can add guests, send invites, set up ushers and open the scanner.",
            ]
          : [
              "Getting your first event ready takes about ten minutes:",
              "1. Create your event: names, date, venue and a photo.",
              "2. Add your guests one by one, or upload your list (Excel, CSV or PDF).",
              "3. Design the invite card, then send each guest their invite on WhatsApp, Instagram, email or any app.",
              "4. Add your ushers. Each one gets a scanner link and a PIN for the day.",
            ]),
        `Please confirm ${o.email} is your email with the button below (it works for ${VERIFY_HOURS} hours). We only use it for your account, such as resetting your password.`,
      ],
      button: { label: "Confirm my email", url: `${siteUrl()}/verify-email/${token}` },
      footer: `Questions? Open Settings → Help in the app. Didn't create a ${APP_NAME} account? You can ignore this email.`,
    });
    const r = await sendEmail({ to: o.email, subject: `Welcome to ${APP_NAME}`, html, text });
    if (r.sent) await sql`UPDATE organisers SET welcome_sent_at = now() WHERE id = ${o.id} AND welcome_sent_at IS NULL`;
    return r;
  }
  const { html, text } = brandedEmail({
    heading: "Confirm your email",
    paragraphs: [
      `Hi ${name},`,
      `Please confirm that ${o.email} is your email address for your ${APP_NAME} account "${o.username}". We use it to reset your password if you ever forget it.`,
      `The button works for ${VERIFY_HOURS} hours.`,
    ],
    button: { label: "Confirm my email", url: `${siteUrl()}/verify-email/${token}` },
    footer: `Didn't create a ${APP_NAME} account? You can ignore this email.`,
  });
  return sendEmail({ to: o.email, subject: `Confirm your email for ${APP_NAME}`, html, text });
}

/**
 * Uses a confirm link (once). Only verifies if the account still has the address the link was sent to.
 * Returns the username on success.
 */
export async function confirmEmail(token: string): Promise<{ username: string; email: string } | null> {
  if (!isVerifyTokenShape(token)) return null;
  return sql.begin(async (tx) => {
    const [v] = await tx<{ organiser_id: number; email: string }[]>`
      UPDATE email_verifications SET used_at = now()
      WHERE token_hash = ${hash(token)} AND used_at IS NULL AND expires_at > now()
      RETURNING organiser_id, email`;
    if (!v) return null;
    const [o] = await tx<{ username: string; email: string }[]>`
      UPDATE organisers SET email_verified_at = coalesce(email_verified_at, now())
      WHERE id = ${v.organiser_id} AND lower(email) = ${v.email}
      RETURNING username, email`;
    return o ?? null;
  });
}
