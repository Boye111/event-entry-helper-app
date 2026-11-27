import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { requireEvent } from "@/lib/auth";
import { deleteEvent, updateEvent } from "@/lib/events";
import { parseId, type IdCtx } from "@/lib/http";
import { eventSchema, firstError } from "@/lib/validation";

export async function PATCH(req: Request, ctx: IdCtx) {
  const auth = await requireEvent(await parseId(ctx));
  if (auth.error) return auth.error;
  const id = auth.event.id;
  const parsed = eventSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const e = parsed.data;
  const event = await updateEvent(id, { ...e, event_date: e.event_date ? new Date(e.event_date).toISOString() : null });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  await logActivity(auth.session, "edited the event details", { event });
  return NextResponse.json({ event });
}

/** Deletes the event with ALL its guests and ushers. The UI makes the organiser type the name first. */
export async function DELETE(_req: Request, ctx: IdCtx) {
  const auth = await requireEvent(await parseId(ctx), "manage");
  if (auth.error) return auth.error;
  // Logged first: the log row keeps the event's name after the event itself is gone.
  await logActivity(auth.session, "deleted the event", { event: auth.event });
  if (!(await deleteEvent(auth.event.id))) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
