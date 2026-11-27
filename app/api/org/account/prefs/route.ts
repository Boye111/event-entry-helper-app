import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { hideProfileReminder, setGuideHidden, setTourSeen } from "@/lib/organisers";

const schema = z.object({
  /** Hide (true) or bring back (false) the getting-started checklist on /dashboard. */
  guideHidden: z.boolean().optional(),
  /** "Not now" on the finish-your-profile banner (comes back at the next login). */
  profileLater: z.literal(true).optional(),
  /** Welcome tour finished / skipped (true) or "show it again" (false). */
  tourSeen: z.boolean().optional(),
});

export async function POST(req: Request) {
  const auth = await requireRole("organiser");
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const id = auth.session.organiserId!;
  if (parsed.data.guideHidden !== undefined) await setGuideHidden(id, parsed.data.guideHidden);
  if (parsed.data.profileLater) await hideProfileReminder(id);
  if (parsed.data.tourSeen !== undefined) await setTourSeen(id, parsed.data.tourSeen);
  return NextResponse.json({ ok: true });
}
