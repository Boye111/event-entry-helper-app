import { NextResponse } from "next/server";
import { requireEvent } from "@/lib/auth";
import { guestRoomLeft } from "@/lib/config";
import { createGuest, listGuests } from "@/lib/guests";
import { parseId, type IdCtx } from "@/lib/http";
import { firstError, guestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: IdCtx) {
  const { event, error } = await requireEvent(await parseId(ctx));
  if (error) return error;
  return NextResponse.json({ guests: await listGuests(event.id) });
}

export async function POST(req: Request, ctx: IdCtx) {
  const { event, error } = await requireEvent(await parseId(ctx));
  if (error) return error;
  const parsed = guestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const room = await guestRoomLeft(event.id);
  if (room.left < 1) {
    return NextResponse.json(
      { error: `This event has reached its limit of ${room.max} guests. Ask the app owner for more.` },
      { status: 403 },
    );
  }
  return NextResponse.json({ guest: await createGuest(event.id, parsed.data) }, { status: 201 });
}
