import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { requireRowOf } from "@/lib/auth";
import { deleteGuest, updateGuest } from "@/lib/guests";
import { firstError, guestSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function parseId(ctx: Ctx) {
  const n = Number((await ctx.params).id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PATCH(req: Request, ctx: Ctx) {
  const id = await parseId(ctx);
  const auth = await requireRowOf("guests", id);
  if (auth.error) return auth.error;
  const parsed = guestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const guest = await updateGuest(id!, parsed.data);
  if (!guest) return NextResponse.json({ error: "Guest not found" }, { status: 404 });
  if (guest === "too_few_seats") {
    return NextResponse.json(
      { error: "More people have already come in on this invite than that. Undo the check-in first, or keep more seats." },
      { status: 400 },
    );
  }
  return NextResponse.json({ guest });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const id = await parseId(ctx);
  const auth = await requireRowOf("guests", id);
  if (auth.error) return auth.error;
  const name = await deleteGuest(id!);
  if (!name) return NextResponse.json({ error: "Guest not found" }, { status: 404 });
  await logActivity(auth.session, "deleted a guest", { event: auth.event, detail: name });
  return NextResponse.json({ ok: true });
}
