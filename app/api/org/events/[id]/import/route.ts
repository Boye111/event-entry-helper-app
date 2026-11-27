import { NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { requireEvent } from "@/lib/auth";
import { guestRoomLeft } from "@/lib/config";
import { createGuests, type GuestInput } from "@/lib/guests";
import { parseId, type IdCtx } from "@/lib/http";
import { guestSchema } from "@/lib/validation";

const schema = z.object({ rows: z.array(z.unknown()).min(1).max(5000) });

export async function POST(req: Request, ctx: IdCtx) {
  const { session, event, error } = await requireEvent(await parseId(ctx));
  if (error) return error;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "No rows to import." }, { status: 400 });

  const valid: GuestInput[] = [];
  const errors: string[] = [];
  parsed.data.rows.forEach((row, i) => {
    const r = guestSchema.safeParse(row);
    if (r.success) valid.push(r.data);
    else errors.push(`Row ${i + 2}: ${r.error.issues[0]?.message}`);
  });
  if (errors.length) return NextResponse.json({ error: "Fix these rows first.", errors }, { status: 400 });

  const room = await guestRoomLeft(event.id);
  if (valid.length > room.left) {
    return NextResponse.json(
      {
        error:
          room.left === 0
            ? `This event has reached its limit of ${room.max} guests. Ask the app owner for more.`
            : `This list has ${valid.length} guests but the event only has room for ${room.left} more (limit ${room.max}). Remove some rows, or ask the app owner for more.`,
      },
      { status: 403 },
    );
  }
  const imported = await createGuests(event.id, valid);
  await logActivity(session, "imported a guest list", { event, detail: `${imported} guests` });
  return NextResponse.json({ imported });
}
