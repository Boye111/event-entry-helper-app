import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { logActivity } from "@/lib/activity";
import { requireEvent } from "@/lib/auth";
import { cardDesignSchema, readDesign } from "@/lib/cardDesign";
import { renderCard } from "@/lib/cardImage";
import { saveCardDesign } from "@/lib/events";
import { parseId, type IdCtx } from "@/lib/http";
import { APP_NAME } from "@/lib/site";
import { firstError } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Preview of the invite card for a design that may not be saved yet (?d=<design JSON>), with a sample
 * guest. The QR is a harmless placeholder that does not open any invitation.
 */
export async function GET(req: Request, ctx: IdCtx) {
  const auth = await requireEvent(await parseId(ctx));
  if (auth.error) return auth.error;
  const raw = new URL(req.url).searchParams.get("d");
  let design = readDesign(auth.event.card_design);
  if (raw) {
    try {
      design = readDesign(JSON.parse(raw));
    } catch {}
  }
  const qr = await QRCode.toDataURL(`${APP_NAME} sample card: this is not a real invitation`, {
    errorCorrectionLevel: "Q",
    margin: 2,
    width: 520,
  });
  return renderCard({
    event: auth.event,
    guest: { name: "Adaeze Bello", seats: 2 },
    qr,
    design,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/** Save the card design. Owner and helpers can change it. */
export async function PUT(req: Request, ctx: IdCtx) {
  const auth = await requireEvent(await parseId(ctx));
  if (auth.error) return auth.error;
  const parsed = cardDesignSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  await saveCardDesign(auth.event.id, parsed.data);
  await logActivity(auth.session, "changed the invite card design", { event: auth.event });
  return NextResponse.json({ design: parsed.data });
}
