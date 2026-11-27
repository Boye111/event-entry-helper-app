"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { InviteCardFace } from "@/components/InviteCardFace";
import { DEFAULT_DESIGN, FONTS, FRAMES, THEMES, paletteOf, type CardDesign } from "@/lib/cardDesign";
import { card, errorBox, input, label, primaryBtn, secondaryBtn } from "./styles";

type EventBits = {
  id: number;
  title: string;
  kicker: string;
  when: string | null;
  venue: string | null;
  photoUrl: string | null;
};

/**
 * Invite card designer: colours, lettering, frame and wording, with a live preview drawn in the page and
 * a button to render the exact image guests receive.
 */
export function CardDesigner({ event, initial }: { event: EventBits; initial: CardDesign }) {
  const router = useRouter();
  const [d, setD] = useState<CardDesign>(initial);
  const [saved, setSaved] = useState<CardDesign>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [realUrl, setRealUrl] = useState<string | null>(null);
  const set = (patch: Partial<CardDesign>) => {
    setMsg(null);
    setD((x) => ({ ...x, ...patch }));
  };
  const dirty = JSON.stringify(d) !== JSON.stringify(saved);
  const pal = paletteOf(d);
  const previewUrl = useMemo(() => `/api/org/events/${event.id}/card?d=${encodeURIComponent(JSON.stringify(d))}`, [d, event.id]);

  async function save() {
    setBusy(true);
    const res = await fetch(`/api/org/events/${event.id}/card`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(d),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setMsg({ ok: false, text: data?.error || "Could not save. Check your internet." });
    setSaved(d);
    setMsg({ ok: true, text: "Saved. Every guest's card, invite page and WhatsApp preview now uses this design." });
    router.refresh();
  }

  const chip = (on: boolean) =>
    `rounded-full px-3.5 py-2 text-sm transition active:scale-95 ${on ? "bg-ink text-on-ink" : "bg-surface ring-1 ring-ink/15 hover:bg-ink/5"}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-10">
      <div className="space-y-5">
        <fieldset className={`${card} p-5`}>
          <legend className="sr-only">Colours</legend>
          <p className="font-semibold">Colours</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries(THEMES).map(([key, t]) => (
              <button
                key={key}
                type="button"
                onClick={() => set({ theme: key, accent: null })}
                aria-pressed={d.theme === key}
                className={`rounded-xl p-2 text-left text-sm transition ${d.theme === key ? "ring-2 ring-gold" : "ring-1 ring-ink/10 hover:ring-ink/30"}`}
              >
                <span className="flex h-10 overflow-hidden rounded-lg">
                  <span className="flex-1" style={{ background: t.bg[0] }} />
                  <span className="flex-1" style={{ background: t.bg[1] }} />
                  <span className="w-4" style={{ background: t.accent }} />
                </span>
                <span className="mt-1.5 block">{t.label}</span>
              </button>
            ))}
          </div>
          <label className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <span className="font-medium">Accent colour (lines and frame)</span>
            <input
              type="color"
              value={d.accent ?? pal.accent}
              onChange={(e) => set({ accent: e.target.value })}
              className="h-9 w-14 cursor-pointer rounded-md border border-ink/15 bg-surface"
              aria-label="Accent colour"
            />
            {d.accent && (
              <button type="button" className="text-ink/60 underline underline-offset-2" onClick={() => set({ accent: null })}>
                Use the theme&apos;s colour
              </button>
            )}
          </label>
        </fieldset>

        <fieldset className={`${card} p-5`}>
          <legend className="sr-only">Lettering and frame</legend>
          <p className="font-semibold">Lettering for the names</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(FONTS).map(([key, f]) => (
              <button key={key} type="button" onClick={() => set({ font: key })} aria-pressed={d.font === key} className={chip(d.font === key)}>
                {f.label}
              </button>
            ))}
          </div>
          <p className="mt-5 font-semibold">Frame</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(FRAMES).map(([key, labelText]) => (
              <button
                key={key}
                type="button"
                onClick={() => set({ frame: key as CardDesign["frame"] })}
                aria-pressed={d.frame === key}
                className={chip(d.frame === key)}
              >
                {labelText}
              </button>
            ))}
          </div>
          <label className="mt-5 flex items-center gap-3 text-sm">
            <input type="checkbox" checked={d.showPhoto} onChange={(e) => set({ showPhoto: e.target.checked })} className="h-5 w-5 accent-[var(--sage)]" />
            <span>
              Show the event photo or flyer on the card
              {!event.photoUrl && <span className="block text-ink/55">(No photo yet: add one under Details.)</span>}
            </span>
          </label>
        </fieldset>

        <fieldset className={`${card} space-y-4 p-5`}>
          <legend className="sr-only">Wording</legend>
          <p className="font-semibold">Wording</p>
          <label className={label}>
            Line above the title
            <input className={`${input} mt-1`} maxLength={60} placeholder={event.kicker} value={d.kicker} onChange={(e) => set({ kicker: e.target.value })} />
            <span className="mt-1 block text-xs font-normal text-ink/55">Leave empty for “{event.kicker}”.</span>
          </label>
          <label className={label}>
            Greeting before the guest&apos;s name
            <input className={`${input} mt-1`} maxLength={30} placeholder="Dear" value={d.greeting} onChange={(e) => set({ greeting: e.target.value })} />
            <span className="mt-1 block text-xs font-normal text-ink/55">e.g. Dear, Hello, Our dear. Empty shows only the name.</span>
          </label>
          <label className={label}>
            Your own short line <span className="font-normal text-ink/50">(optional)</span>
            <input
              className={`${input} mt-1`}
              maxLength={140}
              placeholder="Together with their families"
              value={d.message}
              onChange={(e) => set({ message: e.target.value })}
            />
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={save} disabled={busy || !dirty} className={primaryBtn}>
            {busy ? "Saving…" : dirty ? "Save design" : "Saved"}
          </button>
          <button type="button" onClick={() => setRealUrl(previewUrl)} className={secondaryBtn}>
            See the real card
          </button>
          <button type="button" onClick={() => set({ ...DEFAULT_DESIGN })} className="text-sm text-ink/60 underline underline-offset-2">
            Back to classic
          </button>
        </div>
        {msg && (
          <p className={msg.ok ? "rounded-lg bg-green-50 px-4 py-2 text-sm text-green-800 dark:bg-green-900/30 dark:text-green-300" : errorBox}>
            {msg.text}
          </p>
        )}
      </div>

      {/* On phones the preview comes first (smaller) so changes are visible while choosing. */}
      <div className="order-first mx-auto w-full max-w-[260px] lg:order-none lg:sticky lg:top-36 lg:mx-0 lg:max-w-none lg:self-start">
        <p className="mb-2 text-sm font-medium text-ink/70">Live preview</p>
        <InviteCardFace
          design={d}
          kicker={d.kicker || event.kicker}
          title={event.title}
          guestName="Adaeze Bello"
          when={event.when}
          venue={event.venue}
          seats={2}
          photoSrc={event.photoUrl}
          className="shadow-lg"
        />
        <p className="mt-2 text-xs text-ink/55">A sample guest. Each real card has the guest&apos;s own name and QR code.</p>
      </div>

      {realUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="The real card"
          onClick={() => setRealUrl(null)}
        >
          <div className="max-h-full w-full max-w-md overflow-auto rounded-2xl bg-surface p-3" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={realUrl} alt="The invite card image as guests receive it (sample guest)" className="w-full rounded-lg bg-ink/5" style={{ aspectRatio: "1080/1350" }} />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-ink/60">The exact image, with a sample guest. {dirty && "Not saved yet."}</p>
              <button type="button" className={secondaryBtn} onClick={() => setRealUrl(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
