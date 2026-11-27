import jpeg from "jpeg-js";
import { ImageResponse } from "next/og";
import { PNG } from "pngjs";
import { renderPreview } from "@/lib/cardImage";
import { loadInvite } from "@/lib/invite";

export const dynamic = "force-dynamic";

/**
 * Link-preview thumbnail for WhatsApp / iMessage / Facebook (1200x630).
 * Deliberately has NO QR code: it stays small (WhatsApp drops previews over ~300 KB),
 * and the QR only shows once the guest opens their link. Read-only, never checks in.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const data = await loadInvite(code);
  if (!data) return new Response("Not found", { status: 404 });
  return toJpeg(await renderPreview(data.event, data.guest.name));
}

/**
 * next/og only makes PNGs, which are huge for photos (600 KB+); WhatsApp skips previews over
 * ~300 KB. Re-encode as JPEG (~50-150 KB) in plain JavaScript, so it works on any server.
 * Falls back to the PNG if anything goes wrong.
 */
async function toJpeg(png: ImageResponse): Promise<Response> {
  const buf = Buffer.from(await png.arrayBuffer());
  const headers = { "Cache-Control": "public, max-age=300" };
  try {
    const decoded = PNG.sync.read(buf);
    const jpg = jpeg.encode({ data: decoded.data, width: decoded.width, height: decoded.height }, 80);
    return new Response(new Uint8Array(jpg.data), { headers: { ...headers, "Content-Type": "image/jpeg" } });
  } catch (e) {
    console.error("og: jpeg conversion failed, sending png", e);
    // Short reason in a header so a failing deploy can be diagnosed with curl -I.
    const reason = String(e instanceof Error ? e.message : e).replace(/[^ -~]/g, " ").slice(0, 160);
    return new Response(new Uint8Array(buf), {
      headers: { ...headers, "Content-Type": "image/png", "X-Og-Fallback": reason },
    });
  }
}
