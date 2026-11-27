import { NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { brandedEmail, emailConfigured, sendEmail } from "@/lib/email";
import { displayName, getOrganiserByUsername, getOrganisersByEmail, type Organiser } from "@/lib/organisers";
import { createReset, recentResets, RESET_MINUTES } from "@/lib/passwordReset";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { APP_NAME } from "@/lib/site";
import { siteUrl } from "@/lib/siteUrl";

const schema = z.object({ identifier: z.string().trim().min(1).max(200) });

/**
 * Forgot password: emails a one-time link (valid 60 minutes) to the account's email.
 * Always answers the same way, so it can't be used to find out which usernames or emails exist.
 */
export async function POST(req: Request) {
  if (!rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Wait 15 minutes and try again." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter your username or email." }, { status: 400 });
  const id = parsed.data.identifier;

  // Live site without email set up: say so plainly instead of pretending an email is on its way.
  if (!emailConfigured() && process.env.NODE_ENV === "production") {
    return NextResponse.json({ ok: true, emailReady: false });
  }

  const accounts: Organiser[] = id.includes("@")
    ? await getOrganisersByEmail(id)
    : [await getOrganiserByUsername(id)].filter((o): o is Organiser => !!o);

  for (const org of accounts) {
    if (!org.active || !org.email) continue;
    if ((await recentResets(org.id, 15)) >= 3) continue; // don't flood their inbox
    const token = await createReset(org.id);
    const url = `${siteUrl()}/reset-password/${token}`;
    const { html, text } = brandedEmail({
      heading: "Reset your password",
      paragraphs: [
        `Hi ${displayName(org)},`,
        `Someone (hopefully you) asked to reset the password for your ${APP_NAME} account "${org.username}".`,
        `The button below works once and expires in ${RESET_MINUTES} minutes.`,
      ],
      button: { label: "Choose a new password", url },
      footer: "Didn't ask for this? Ignore this email; your password stays the same.",
    });
    await sendEmail({ to: org.email, subject: `Reset your ${APP_NAME} password`, html, text });
    await logActivity({ kind: "organiser", id: org.id, name: org.username }, "asked for a password reset email");
  }
  return NextResponse.json({ ok: true, emailReady: true });
}
