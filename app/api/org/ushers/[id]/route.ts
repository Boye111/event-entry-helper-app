import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { requireRowOf } from "@/lib/auth";
import { deleteUsher, setUsherActive } from "@/lib/ushers";
import { usherPatchSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function parseId(ctx: Ctx) {
  const n = Number((await ctx.params).id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** { active: false } turns the usher off (logs them out); { active: true } lets them log in again. */
export async function PATCH(req: Request, ctx: Ctx) {
  const id = await parseId(ctx);
  const auth = await requireRowOf("ushers", id);
  if (auth.error) return auth.error;
  const parsed = usherPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const name = await setUsherActive(id!, parsed.data.active);
  if (!name) return NextResponse.json({ error: "Usher not found" }, { status: 404 });
  await logActivity(auth.session, parsed.data.active ? "turned an usher back on" : "turned an usher off", {
    event: auth.event,
    detail: name,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const id = await parseId(ctx);
  const auth = await requireRowOf("ushers", id);
  if (auth.error) return auth.error;
  const name = await deleteUsher(id!);
  if (!name) return NextResponse.json({ error: "Usher not found" }, { status: 404 });
  await logActivity(auth.session, "removed an usher", { event: auth.event, detail: name });
  return NextResponse.json({ ok: true });
}
