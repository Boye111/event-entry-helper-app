import { NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { requireEvent } from "@/lib/auth";
import { dailyBulkLimit, emailConfigured } from "@/lib/email";
import { eventTitle } from "@/lib/eventTypes";
import { countToEmail, guestsToEmail, invitesEmailedToday, markInvite } from "@/lib/guests";
import { type IdCtx, parseId } from "@/lib/http";
import { sendInviteEmail } from "@/lib/inviteEmail";
import { getOrganiser } from "@/lib/organisers";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Bulk email invites, a few at a time: the page calls this again and again (passing `after`, the last guest id
// done) and shows progress, so no single request runs long and the organiser can stop at any point.
const BATCH = 10;
const schema = z.object({
  mode: z.enum(["unsent", "all"]),
  after: z.coerce.number().int().min(0).default(0),
  /** First call of a run: logged once in the activity log. */
  start: z.boolean().optional(),
});

/** How many would be emailed, before starting. */
export async function GET(req: Request, ctx: IdCtx) {
  const auth = await requireEvent(await parseId(ctx));
  if (auth.error) return auth.error;
  const id = auth.event.id;
  return NextResponse.json({
    configured: emailConfigured() || process.env.NODE_ENV !== "production",
    unsent: await countToEmail(id, "unsent", 0),
    withEmail: await countToEmail(id, "all", 0),
    leftToday: Math.max(0, dailyBulkLimit() - (await invitesEmailedToday())),
  });
}

export async function POST(req: Request, ctx: IdCtx) {
  const auth = await requireEvent(await parseId(ctx));
  if (auth.error) return auth.error;
  if (!rateLimit(`send-email:${clientIp(req)}`, 120, 15 * 60_000)) {
    return NextResponse.json({ error: "Sending too fast. Wait a few minutes and continue." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  if (!emailConfigured() && process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Email isn't set up on this site yet. Ask the app owner." }, { status: 400 });
  }
  const leftToday = dailyBulkLimit() - (await invitesEmailedToday());
  if (leftToday <= 0) {
    return NextResponse.json(
      { error: "Today's email limit is reached (about 450 a day). Continue tomorrow, or send the rest on WhatsApp." },
      { status: 429 },
    );
  }

  const { mode, after, start } = parsed.data;
  const event = auth.event;
  const title = eventTitle(event);
  const owner = event.organiser_id ? await getOrganiser(event.organiser_id) : null;
  const batch = await guestsToEmail(event.id, mode, after, Math.min(BATCH, leftToday));
  if (start) {
    await logActivity(auth.session, mode === "all" ? "emailed invites to everyone" : "emailed invites to guests not yet emailed", {
      event,
    });
  }

  let sent = 0;
  const failed: string[] = [];
  for (const guest of batch) {
    const r = await sendInviteEmail({ event, title, guest, replyTo: owner?.email ?? null });
    if (r.sent) {
      sent++;
      await markInvite(guest.id, "emailed");
    } else failed.push(guest.name);
  }
  const last = batch.at(-1)?.id ?? after;
  const remaining = batch.length ? await countToEmail(event.id, mode, last) : 0;
  return NextResponse.json({ sent, failed, after: last, remaining });
}
