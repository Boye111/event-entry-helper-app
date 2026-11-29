import { NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { sendVerification } from "@/lib/emailVerify";
import { setSession } from "@/lib/auth";
import { isInviteTokenShape } from "@/lib/invites";
import { signupOpen, signupWithInvite } from "@/lib/organisers";
import { hashPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { firstError, fullNameSchema, newPasswordSchema, requiredEmailSchema, usernameSchema } from "@/lib/validation";

const schema = z.object({
  /** Invite link token. Without one this is open sign-up (only while the super admin allows it). */
  token: z.string().refine(isInviteTokenShape, "This invite link isn't valid.").optional(),
  fullName: fullNameSchema.optional(),
  username: usernameSchema,
  email: requiredEmailSchema,
  password: newPasswordSchema,
});

const ERRORS = {
  username: [409, "That username is taken. Pick another one."],
  email: [409, "An account with this email already exists. Log in, or use Forgot password."],
  invite: [410, "This invite link has already been used, expired or was cancelled."],
  closed: [403, "New sign-ups are paused right now. Ask the app owner for an invite link."],
} as const;

/** New account: from an invite link (organiser or helper), or open sign-up from the landing page. */
export async function POST(req: Request) {
  if (!rateLimit(`signup:${clientIp(req)}`, 10, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Wait 15 minutes and try again." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const { token, username, email, password, fullName } = parsed.data;

  const account = { username, email, fullName: fullName ?? null, passwordHash: await hashPassword(password) };
  const result = token ? await signupWithInvite(token, account) : await signupOpen(account);
  if ("error" in result) {
    const [status, error] = ERRORS[result.error];
    return NextResponse.json({ error }, { status });
  }
  const org = result.organiser;
  await setSession({ role: "organiser", name: org.username, organiserId: org.id, organiserVersion: org.version });
  await logActivity(
    { kind: "organiser", id: org.id, name: org.username },
    token ? `created an account from an invite (${org.role})` : "signed up",
  );
  await sendVerification(org, { welcome: true }); // welcome + confirm-your-email link (no-op when email isn't set up)
  return NextResponse.json({ ok: true }, { status: 201 });
}
