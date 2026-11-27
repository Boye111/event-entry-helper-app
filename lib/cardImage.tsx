import "server-only";
import { ImageResponse } from "next/og";
import { paletteOf, readDesign, withAlpha, type CardDesign } from "./cardDesign";
import { eventTitle, eventType } from "./eventTypes";
import { formatEventDate, formatEventTime, plural } from "./format";
import { fitInside } from "./imageSize";
import { cardFonts, eventPhotoForImage } from "./invite";
import type { EventDetails } from "./types";

type CardGuest = { name: string; seats: number };

/**
 * The invite card image (1080x1350 portrait, good in WhatsApp), drawn from the event's design.
 * Used for real guests (/api/card/[code]) and for the design preview (with a sample guest).
 * `qr` is a data URL; the QR always sits on white so it scans whatever the theme.
 */
export async function renderCard(opts: {
  event: EventDetails;
  guest: CardGuest;
  qr: string;
  design?: CardDesign;
  headers?: Record<string, string>;
}): Promise<ImageResponse> {
  const { event: s, guest, qr } = opts;
  const d = opts.design ?? readDesign(s.card_design);
  const p = paletteOf(d);
  const [photo, fonts] = await Promise.all([d.showPhoto ? eventPhotoForImage(s) : null, cardFonts(d.font)]);
  const photoSrc = photo?.src ?? null;
  // Couple photo or flyer: shown whole (never cropped), at most 300x300 so the QR stays big.
  const box = fitInside(photo?.size ?? null, 300, 300);
  const date = formatEventDate(s.event_date);
  const time = formatEventTime(s.event_date);
  const qrSize = photoSrc ? (d.message ? 330 : 360) : d.message ? 400 : 440;
  // Satori can't draw "double" borders, so the double frame is an outer line around the inner frame.
  const line = `3px solid ${withAlpha(p.accent, 0.6)}`;
  const outer = d.frame === "double" ? { border: `2px solid ${withAlpha(p.accent, 0.45)}`, padding: 12, borderRadius: 40 } : {};
  const inner = d.frame === "none" ? {} : { border: line };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          background: `linear-gradient(180deg, ${p.bg[0]} 0%, ${p.bg[1]} 100%)`,
          color: p.ink,
          fontFamily: "Body",
          fontWeight: 500,
          fontStyle: "normal",
          padding: d.frame === "double" ? 48 : 60,
        }}
      >
        <div style={{ flex: 1, width: "100%", display: "flex", ...outer }}>
        <div
          style={{
            flex: 1,
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 32,
            padding: photoSrc ? "40px 48px" : "56px 48px",
            ...inner,
          }}
        >
          {photoSrc && (
            <div
              style={{
                display: "flex",
                borderRadius: 16,
                overflow: "hidden",
                border: `3px solid ${withAlpha(p.accent, 0.6)}`,
                marginBottom: 26,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoSrc} width={box.width} height={box.height} alt="" />
            </div>
          )}
          <div style={{ fontSize: 26, letterSpacing: 8, color: p.muted, textTransform: "uppercase", textAlign: "center" }}>
            {d.kicker || eventType(s.type).kicker}
          </div>
          <div
            style={{
              fontFamily: "Title",
              fontSize: (photoSrc ? 68 : 84) * (d.font === "script" ? 1.25 : 1),
              marginTop: 16,
              textAlign: "center",
              lineHeight: 1.1,
            }}
          >
            {eventTitle(s)}
          </div>
          <div style={{ width: 160, height: 2, background: p.accent, margin: photoSrc ? "20px 0" : "28px 0" }} />
          <div style={{ fontSize: 44, fontStyle: "italic", fontWeight: 400 }}>
            {`${d.greeting ? `${d.greeting} ` : ""}${guest.name},`}
          </div>
          <div
            style={{
              fontSize: 30,
              marginTop: 16,
              textAlign: "center",
              color: p.soft,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {date && <span>{`${date}${time ? ` · ${time}` : ""}`}</span>}
            {s.venue && <span style={{ marginTop: 6 }}>{s.venue}</span>}
            {d.message && <span style={{ marginTop: 14, fontStyle: "italic", fontWeight: 400, fontSize: 28 }}>{d.message}</span>}
          </div>
          <div style={{ display: "flex", background: "white", padding: 18, borderRadius: 24, marginTop: photoSrc ? 24 : 34 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} width={qrSize} height={qrSize} alt="" />
          </div>
          <div style={{ fontSize: 28, marginTop: 22, color: p.soft }}>
            {`Show this QR at the gate · Admits ${plural(guest.seats, "person", "people")}`}
          </div>
        </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts, headers: opts.headers },
  );
}

/**
 * Link-preview thumbnail for WhatsApp / iMessage / Facebook (1200x630). Deliberately has NO QR code:
 * it stays small (WhatsApp drops previews over ~300 KB), and the QR only shows once the guest opens the link.
 */
export async function renderPreview(event: EventDetails, guestName: string): Promise<ImageResponse> {
  const d = readDesign(event.card_design);
  const p = paletteOf(d);
  const [photo, fonts] = await Promise.all([d.showPhoto ? eventPhotoForImage(event) : null, cardFonts(d.font)]);
  // Couple photo or flyer: shown whole (never cropped), at most 360x500.
  const box = fitInside(photo?.size ?? null, 360, 500);
  const when = [formatEventDate(event.event_date), event.venue].filter(Boolean).join(" · ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 56,
          padding: "56px 72px",
          background: `linear-gradient(135deg, ${p.bg[0]} 0%, ${p.bg[1]} 100%)`,
          color: p.ink,
          fontFamily: "Body",
          // Without these, the font matcher picks the italic face for every line.
          fontWeight: 500,
          fontStyle: "normal",
        }}
      >
        {photo && (
          <div
            style={{
              display: "flex",
              flexShrink: 0,
              borderRadius: 20,
              overflow: "hidden",
              border: `4px solid ${withAlpha(p.accent, 0.6)}`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} width={box.width} height={box.height} alt="" />
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: photo ? "flex-start" : "center" }}>
          <div style={{ fontSize: 26, letterSpacing: 7, textTransform: "uppercase", color: p.muted }}>
            {d.kicker || eventType(event.type).kicker}
          </div>
          <div
            style={{
              fontFamily: "Title",
              fontSize: (photo ? 72 : 88) * (d.font === "script" ? 1.2 : 1),
              lineHeight: 1.05,
              marginTop: 16,
              textAlign: photo ? "left" : "center",
            }}
          >
            {eventTitle(event)}
          </div>
          <div style={{ width: 140, height: 3, background: p.accent, margin: "28px 0" }} />
          <div style={{ fontSize: 40, fontStyle: "italic", fontWeight: 400 }}>{`${guestName}, you're invited`}</div>
          {when && <div style={{ fontSize: 28, marginTop: 16, color: p.soft }}>{when}</div>}
          <div style={{ fontSize: 24, marginTop: 28, color: p.muted }}>Tap to open your invitation & entry QR</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
}
