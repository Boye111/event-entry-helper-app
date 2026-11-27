import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { moveEvent } from "@/lib/events";
import { parseId, type IdCtx } from "@/lib/http";

const schema = z.object({ organiserId: z.number().int().positive() });

/** Hands an event (with its guests and ushers) to another organiser. */
export async function PATCH(req: Request, ctx: IdCtx) {
  const auth = await requireRole("super");
  if (auth.error) return auth.error;
  const id = await parseId(ctx);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose an organiser." }, { status: 400 });
  const moved = id ? await moveEvent(id, parsed.data.organiserId) : null;
  if (!moved) return NextResponse.json({ error: "Event or organiser not found." }, { status: 404 });
  await logActivity(auth.session, "moved the event to another organiser", {
    event: { id: id!, name: moved.name },
    detail: `new owner: ${moved.owner}`,
  });
  return NextResponse.json({ ok: true });
}
