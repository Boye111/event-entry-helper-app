import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRowOf } from "@/lib/auth";
import { markInvite } from "@/lib/guests";

const schema = z.object({ how: z.enum(["shared", "unsent"]) });

/** The organiser sent this guest their invite by hand (WhatsApp / another app), or wants it marked not sent. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const n = Number((await params).id);
  const id = Number.isInteger(n) && n > 0 ? n : null;
  const auth = await requireRowOf("guests", id);
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  await markInvite(id!, parsed.data.how);
  return NextResponse.json({ ok: true });
}
