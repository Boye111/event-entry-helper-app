import { NextResponse } from "next/server";
import { isValidCodeShape } from "@/lib/codes";
import { getGuestByCode, setRsvp } from "@/lib/guests";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { firstError, rsvpSchema } from "@/lib/validation";

/**
 * A guest answers Coming / Not coming from their invite page. Public (the code in the link is the key),
 * rate-limited, and it NEVER checks anyone in: it only stores the answer.
 */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!rateLimit(`rsvp:${clientIp(req)}`, 30, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  }
  const { code } = await params;
  if (!isValidCodeShape(code)) return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  const parsed = rsvpSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const guest = await setRsvp(code, parsed.data);
  if (!guest) {
    if (!(await getGuestByCode(code))) return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
    return NextResponse.json(
      { error: "This invitation can't take an answer (it may already be checked in, or the hosts turned RSVP off)." },
      { status: 409 },
    );
  }
  return NextResponse.json({ rsvp: { status: guest.rsvp_status, count: guest.rsvp_count, note: guest.rsvp_note } });
}
