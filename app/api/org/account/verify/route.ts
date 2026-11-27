import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { emailConfigured } from "@/lib/email";
import { recentVerifications, sendVerification } from "@/lib/emailVerify";
import { getOrganiser } from "@/lib/organisers";

/** "Resend the confirm email" for the logged-in account. At most 3 links per 15 minutes. */
export async function POST() {
  const auth = await requireRole("organiser");
  if (auth.error) return auth.error;
  const o = await getOrganiser(auth.session.organiserId!);
  if (!o) return NextResponse.json({ error: "Please log in again." }, { status: 401 });
  if (!o.email) return NextResponse.json({ error: "Add an email to your profile first." }, { status: 400 });
  if (o.email_verified_at) return NextResponse.json({ ok: true, alreadyVerified: true });
  if (!emailConfigured() && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Email isn't switched on yet. Ask the app owner." }, { status: 503 });
  }
  if ((await recentVerifications(o.id, 15)) >= 3) {
    return NextResponse.json({ error: "We've sent a few already. Check your spam folder, or try again in 15 minutes." }, { status: 429 });
  }
  const r = await sendVerification(o);
  if (!r.sent && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "The email couldn't be sent. Try again in a few minutes." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
