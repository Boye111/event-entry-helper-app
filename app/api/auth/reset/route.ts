import { NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { setSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { isResetTokenShape, consumeReset } from "@/lib/passwordReset";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { firstError, newPasswordSchema } from "@/lib/validation";

const schema = z.object({
  token: z.string().refine(isResetTokenShape, "This reset link isn't valid."),
  password: newPasswordSchema,
});

/** Sets a new password from an emailed link, logs out everywhere else, and logs in here. */
export async function POST(req: Request) {
  if (!rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Wait 15 minutes and try again." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const org = await consumeReset(parsed.data.token, await hashPassword(parsed.data.password));
  if (!org) {
    return NextResponse.json({ error: "This reset link has expired or was already used. Ask for a new one." }, { status: 410 });
  }
  await setSession({ role: "organiser", name: org.username, organiserId: org.id, organiserVersion: org.version });
  await logActivity({ kind: "organiser", id: org.id, name: org.username }, "reset their password by email");
  return NextResponse.json({ ok: true });
}
