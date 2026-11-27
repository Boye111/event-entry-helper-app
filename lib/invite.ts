import "server-only";
import { FONTS } from "./cardDesign";
import { isValidCodeShape } from "./codes";
import { getEvent, getEventPhoto } from "./events";
import { getGuestByCode } from "./guests";
import { imageSize } from "./imageSize";
import type { EventDetails, Guest } from "./types";

/** Guest + their event for the public invite page / card / preview. Null if the code is unknown. */
export async function loadInvite(code: string): Promise<{ guest: Guest; event: EventDetails } | null> {
  if (!isValidCodeShape(code)) return null;
  const guest = await getGuestByCode(code);
  if (!guest) return null;
  const event = await getEvent(guest.event_id);
  return event ? { guest, event } : null;
}

/** The event photo/flyer as a data URL plus its real size, for next/og images. */
export async function eventPhotoForImage(
  event: EventDetails,
): Promise<{ src: string; size: { width: number; height: number } | null } | null> {
  if (!event.photo_version) return null;
  const photo = await getEventPhoto(event.public_id);
  if (!photo) return null;
  return { src: `data:${photo.type};base64,${photo.data.toString("base64")}`, size: imageSize(photo.data) };
}

// Fonts are kept in memory once loaded (a warm server doesn't fetch them again for every card).
const fontCache = new Map<string, Promise<ArrayBuffer | null>>();

// Loads a Google font as TTF for Satori (next/og). Falls back to the default font if offline.
export function loadFont(family: string, weight: number, italic = false): Promise<ArrayBuffer | null> {
  const key = `${family}|${weight}|${italic}`;
  let p = fontCache.get(key);
  if (!p) {
    p = fetchFont(family, weight, italic).then((f) => {
      if (!f) fontCache.delete(key); // try again next time
      return f;
    });
    fontCache.set(key, p);
  }
  return p;
}

async function fetchFont(family: string, weight: number, italic: boolean): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:ital,wght@${italic ? 1 : 0},${weight}`,
        { headers: { "User-Agent": "Mozilla/4.0" } }, // old UA => TTF instead of WOFF2
      )
    ).text();
    const url = css.match(/src: url\((.+?)\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

type Font = { name: string; data: ArrayBuffer; weight: 400 | 500; style: "normal" | "italic" };

/**
 * Fonts for a card design, named "Title" (big names) and "Body" (normal + italic) for Satori.
 * Script fonts only come in one weight, so the title is loaded at 400 for them.
 */
export async function cardFonts(fontKey: string): Promise<Font[] | undefined> {
  const f = FONTS[fontKey] ?? FONTS.playfair;
  const [title, body, italic] = await Promise.all([
    loadFont(f.title, f.script ? 400 : 500),
    loadFont(f.body, 500),
    loadFont(f.body, 400, true),
  ]);
  const fonts = [
    title && { name: "Title", data: title, weight: 500 as const, style: "normal" as const },
    body && { name: "Body", data: body, weight: 500 as const, style: "normal" as const },
    italic && { name: "Body", data: italic, weight: 400 as const, style: "italic" as const },
  ].filter(Boolean) as Font[];
  return fonts.length ? fonts : undefined;
}
