import { NextResponse } from "next/server";
import { requireRole, scanEventId } from "@/lib/auth";
import { recentEntries } from "@/lib/guests";

export const dynamic = "force-dynamic";

/** Read only: who has been let in at this event (any usher), newest first. Ushers can look, never change. */
export async function GET(req: Request) {
  const auth = await requireRole("scan");
  if (auth.error) return auth.error;
  const params = new URL(req.url).searchParams;
  const eventId = await scanEventId(auth.session, params.get("event"));
  if (!eventId) return NextResponse.json({ error: "Choose an event first." }, { status: 400 });
  const q = (params.get("q") ?? "").trim().slice(0, 60);
  return NextResponse.json({ entries: await recentEntries(eventId, q, q ? 50 : 150) });
}
