import { NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { requireRole, setSession } from "@/lib/auth";
import { getOrganiser, setOrganiserPassword } from "@/lib/organisers";
import { hashPassword, verifyPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { firstError, newPasswordSchema } from "@/lib/validation";

const schema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(200),
  newPassword: newPasswordSchema,
});

/** Change password (needs the current one). Logs out every other phone and browser; this one stays in. */
export async function POST(req: Request) {
  const auth = await requireRole("organiser");
  if (auth.error) return auth.error;
  if (!rateLimit(`account:${clientIp(req)}`, 10, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Wait 15 minutes and try again." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const org = await getOrganiser(auth.session.organiserId!);
  if (!org) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  if (!(await verifyPassword(parsed.data.currentPassword, org.password_hash))) {
    return NextResponse.json({ error: "Current password is wrong." }, { status: 401 });
  }
  await setOrganiserPassword(org.id, await hashPassword(parsed.data.newPassword), true);
  await setSession({ role: "organiser", name: org.username, organiserId: org.id, organiserVersion: org.version + 1 });
  await logActivity(auth.session, "changed their password");
  return NextResponse.json({ ok: true });
}
