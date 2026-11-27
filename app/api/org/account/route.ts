import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { sendVerification } from "@/lib/emailVerify";
import { emailTaken, getOrganiser, updateProfile } from "@/lib/organisers";
import { firstError, profileSchema } from "@/lib/validation";

/** Update the logged-in account's profile: full name, email, phone, business name. */
export async function PATCH(req: Request) {
  const auth = await requireRole("organiser");
  if (auth.error) return auth.error;
  const parsed = profileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const id = auth.session.organiserId!;
  if (parsed.data.email && (await emailTaken(parsed.data.email, id))) {
    return NextResponse.json({ error: "Another account already uses this email." }, { status: 409 });
  }
  const changed = await updateProfile(id, parsed.data);
  if (changed && parsed.data.email) {
    const o = await getOrganiser(id);
    if (o) await sendVerification(o);
  }
  return NextResponse.json({ ok: true, emailChanged: changed });
}
