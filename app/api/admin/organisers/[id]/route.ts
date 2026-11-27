import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { parseId, type IdCtx } from "@/lib/http";
import { deleteOrganiser, getOrganiser, setOrganiserActive, setOrganiserLimits, setOrganiserRole } from "@/lib/organisers";

const limit = z.number().int().min(0).max(100000).nullable();
const schema = z.union([
  z.object({ active: z.boolean() }),
  z.object({ role: z.enum(["organiser", "helper"]) }),
  /** null = use the app-wide default */
  z.object({ maxEvents: limit, maxGuestsPerEvent: limit }),
]);

/**
 * { active: false } turns the account off and logs them out everywhere; { active: true } turns it back on.
 * { role: "organiser" } lets a helper create their own events; { role: "helper" } takes that away.
 * { maxEvents, maxGuestsPerEvent } sets this account's limits (null = app default).
 */
export async function PATCH(req: Request, ctx: IdCtx) {
  const auth = await requireRole("super");
  if (auth.error) return auth.error;
  const id = await parseId(ctx);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = parsed.data;
  const org = id ? await getOrganiser(id) : null;
  if (!org) return NextResponse.json({ error: "Organiser not found." }, { status: 404 });
  if ("active" in d) {
    await setOrganiserActive(org.id, d.active);
    await logActivity(auth.session, d.active ? "turned an account back on" : "turned an account off", { detail: org.username });
  } else if ("role" in d) {
    await setOrganiserRole(org.id, d.role);
    await logActivity(auth.session, `made an account ${d.role === "organiser" ? "an organiser" : "a helper"}`, { detail: org.username });
  } else {
    await setOrganiserLimits(org.id, d.maxEvents, d.maxGuestsPerEvent);
    const show = (n: number | null) => (n === null ? "default" : String(n));
    await logActivity(auth.session, "changed an account's limits", {
      detail: `${org.username}: ${show(d.maxEvents)} events, ${show(d.maxGuestsPerEvent)} guests per event`,
    });
  }
  return NextResponse.json({ ok: true });
}

/** Deletes the organiser with ALL their events, guests and ushers. The UI makes you type DELETE. */
export async function DELETE(_req: Request, ctx: IdCtx) {
  const auth = await requireRole("super");
  if (auth.error) return auth.error;
  const id = await parseId(ctx);
  const org = id ? await getOrganiser(id) : null;
  if (!org || !(await deleteOrganiser(org.id))) {
    return NextResponse.json({ error: "Organiser not found." }, { status: 404 });
  }
  await logActivity(auth.session, "deleted an account and its events", { detail: org.username });
  return NextResponse.json({ ok: true });
}
