// Client-safe. How an event's invite looks: the card image, the WhatsApp preview and the invite page.
import { z } from "zod";

export type Palette = {
  label: string;
  /** Background gradient, top → bottom */
  bg: [string, string];
  ink: string;
  /** Small "The wedding of" line and footer text */
  muted: string;
  /** Lines and frame */
  accent: string;
  /** Body text (date, venue) */
  soft: string;
  dark: boolean;
};

/** Ready-made colour themes. The accent can be overridden with any colour. */
export const THEMES: Record<string, Palette> = {
  ivory: { label: "Classic ivory", bg: ["#faf7f2", "#f3e3dc"], ink: "#2b2622", muted: "#7d8f7a", accent: "#b08d57", soft: "#4a423c", dark: false },
  blush: { label: "Blush rose", bg: ["#fff5f3", "#f6d9d5"], ink: "#4a2b2e", muted: "#b0656f", accent: "#c98a8f", soft: "#6b4448", dark: false },
  sage: { label: "Sage garden", bg: ["#f4f6f0", "#dfe7d8"], ink: "#26322a", muted: "#5f7a5c", accent: "#8aa17f", soft: "#3e4c40", dark: false },
  royal: { label: "Royal purple", bg: ["#f7f2fb", "#e6d8f1"], ink: "#2d1a3d", muted: "#7a4f9c", accent: "#9b6cc0", soft: "#4a3459", dark: false },
  terracotta: { label: "Terracotta", bg: ["#fbf3ec", "#f0d6c3"], ink: "#3a2418", muted: "#b0623a", accent: "#c97b4e", soft: "#5a3a2a", dark: false },
  midnight: { label: "Midnight gold", bg: ["#141b2d", "#0b1020"], ink: "#f5ecd9", muted: "#c9a96a", accent: "#d4b06a", soft: "#d9d2c3", dark: true },
  emerald: { label: "Emerald", bg: ["#0f2a22", "#081a15"], ink: "#f3efe2", muted: "#c7b077", accent: "#d1b46e", soft: "#d6dccf", dark: true },
};

/** Title font choices. `body` is used for the smaller lines (a script font is hard to read small). */
export const FONTS: Record<string, { label: string; title: string; body: string; script?: boolean }> = {
  playfair: { label: "Playfair (classic serif)", title: "Playfair Display", body: "Playfair Display" },
  cormorant: { label: "Cormorant (light, elegant)", title: "Cormorant Garamond", body: "Cormorant Garamond" },
  script: { label: "Great Vibes (handwriting)", title: "Great Vibes", body: "Cormorant Garamond", script: true },
  modern: { label: "Montserrat (modern)", title: "Montserrat", body: "Montserrat" },
};

export const FRAMES = { line: "Thin frame", double: "Double frame", none: "No frame" } as const;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour");

export const cardDesignSchema = z.object({
  theme: z.enum(Object.keys(THEMES) as [string, ...string[]]).default("ivory"),
  /** Overrides the theme's accent (lines and frame). */
  accent: hex.nullable().default(null),
  font: z.enum(Object.keys(FONTS) as [string, ...string[]]).default("playfair"),
  frame: z.enum(Object.keys(FRAMES) as [keyof typeof FRAMES, ...(keyof typeof FRAMES)[]]).default("line"),
  /** Replaces "The wedding of" etc. Empty = the event type's own line. */
  kicker: z.string().trim().max(60).default(""),
  /** Greeting before the guest's name, e.g. "Dear" → "Dear Ada,". */
  greeting: z.string().trim().max(30).default("Dear"),
  /** Short line under the date, e.g. "Together with their families". */
  message: z.string().trim().max(140).default(""),
  showPhoto: z.boolean().default(true),
});

export type CardDesign = z.infer<typeof cardDesignSchema>;

export const DEFAULT_DESIGN: CardDesign = cardDesignSchema.parse({});

/** Whatever is stored (possibly old or partial) → a complete, valid design. */
export function readDesign(raw: unknown): CardDesign {
  const r = cardDesignSchema.safeParse(raw ?? {});
  return r.success ? r.data : DEFAULT_DESIGN;
}

export function paletteOf(d: CardDesign): Palette {
  const p = THEMES[d.theme] ?? THEMES.ivory;
  return d.accent ? { ...p, accent: d.accent } : p;
}

/** "rgba(r,g,b,a)" from "#rrggbb" (for soft frames). */
export function withAlpha(hexColour: string, a: number): string {
  const n = parseInt(hexColour.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
