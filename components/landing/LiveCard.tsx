"use client";

import { useState } from "react";
import { InviteCardFace } from "@/components/InviteCardFace";
import { DEFAULT_DESIGN, FONTS, THEMES, type CardDesign } from "@/lib/cardDesign";

/**
 * The landing page's live thing: type a guest's name, pick colours and lettering, and watch the real
 * card design change. Same themes and fonts as the card designer inside the app.
 */
export function LiveCard() {
  const [name, setName] = useState("Adaeze");
  const [design, setDesign] = useState<CardDesign>({ ...DEFAULT_DESIGN, theme: "royal", font: "script" });
  const set = (patch: Partial<CardDesign>) => setDesign((d) => ({ ...d, ...patch }));

  return (
    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-5" data-reveal>
        <h2 className="font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">Their name, your colours</h2>
        <p className="mt-6 max-w-[46ch] text-[17px] leading-relaxed">
          Every card carries the guest&apos;s own name and their own entry code. Match it to your aso-ebi, your
          venue or your flyer. Try it here.
        </p>

        <label className="mt-8 block max-w-sm">
          <span className="text-[15px] font-medium">Guest&apos;s name</span>
          <input
            value={name}
            maxLength={28}
            onChange={(e) => setName(e.target.value)}
            className="mt-2 w-full rounded-xl bg-ink/[0.06] px-4 py-3.5 text-[17px] text-ink outline-none transition focus-visible:outline-2 focus-visible:outline-gold"
          />
        </label>

        <fieldset className="mt-7">
          <legend className="text-[15px] font-medium">Colours</legend>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {Object.entries(THEMES).map(([key, t]) => (
              <button
                key={key}
                type="button"
                onClick={() => set({ theme: key, accent: null })}
                aria-pressed={design.theme === key}
                title={t.label}
                className={`group flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[15px] transition active:scale-95 ${
                  design.theme === key ? "bg-ink text-on-ink" : "bg-ink/[0.06] hover:bg-ink/10"
                }`}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full" style={{ background: t.accent }}>
                  <span className="h-3 w-3 rounded-full" style={{ background: t.bg[1] }} />
                </span>
                {t.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="text-[15px] font-medium">Lettering</legend>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {Object.entries(FONTS).map(([key, f]) => (
              <button
                key={key}
                type="button"
                onClick={() => set({ font: key })}
                aria-pressed={design.font === key}
                className={`rounded-full px-4 py-2 text-[15px] transition active:scale-95 ${
                  design.font === key ? "bg-ink text-on-ink" : "bg-ink/[0.06] hover:bg-ink/10"
                }`}
              >
                {f.label.split(" (")[0]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="lg:col-span-6 lg:col-start-7" data-reveal style={{ "--d": 2 } as React.CSSProperties}>
        <div className="mx-auto max-w-[440px] rotate-[1.5deg] transition-transform duration-500 hover:rotate-0">
          <InviteCardFace
            design={design}
            kicker="The wedding of"
            title="Tunde & Bisi"
            guestName={name.trim() || "Guest"}
            when="Saturday 12 December 2026 · 2:00 PM"
            venue="Harbour Point, Victoria Island"
            seats={2}
            photoSrc="/landing/couple-traditional.jpg"
          />
        </div>
        <p className="mt-5 text-center text-[15px] text-ink/70">
          A sample card. The real one has a scannable code for each guest.
        </p>
      </div>
    </div>
  );
}
