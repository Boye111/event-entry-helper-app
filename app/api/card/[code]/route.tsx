import { renderCard } from "@/lib/cardImage";
import { loadInvite } from "@/lib/invite";
import { qrDataUrl } from "@/lib/qr";

export const dynamic = "force-dynamic";

// Invite card image (1080x1350, portrait - looks good in WhatsApp), in the event's card design.
// Public, read-only, never checks in.
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const data = await loadInvite(code);
  if (!data) return new Response("Not found", { status: 404 });
  const { guest, event } = data;
  const download = new URL(req.url).searchParams.has("download");
  return renderCard({
    event,
    guest,
    qr: await qrDataUrl(code, 520),
    headers: download
      ? { "Content-Disposition": `attachment; filename="invite-${guest.name.replace(/[^\w-]+/g, "-")}.png"` }
      : { "Cache-Control": "public, max-age=300" },
  });
}
