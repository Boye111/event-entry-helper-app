"use client";

import Link from "next/link";
import { useState } from "react";
import { InviteCardFace } from "@/components/InviteCardFace";
import { DEFAULT_DESIGN, type CardDesign } from "@/lib/cardDesign";

type Row = {
  name: string;
  text: string;
  kicker: string;
  title: string;
  when: string;
  venue: string;
  design: Partial<CardDesign>;
};

const ROWS: Row[] = [
  {
    name: "Weddings",
    text: "Bride's side and groom's side, family and friends, each with their own table and number of seats.",
    kicker: "The wedding of",
    title: "Tunde & Bisi",
    when: "Saturday 12 December 2026",
    venue: "Harbour Point, Victoria Island",
    design: { theme: "ivory", font: "playfair" },
  },
  {
    name: "Introductions & engagements",
    text: "The traditional day, with its own colours and its own guest list, separate from the white wedding.",
    kicker: "The engagement of",
    title: "Ifeoma & Kunle",
    when: "Saturday 21 November 2026",
    venue: "The family house, Enugu",
    design: { theme: "royal", font: "script" },
  },
  {
    name: "Birthdays",
    text: "From a first birthday to Mama at 70. Keep the party to the people you actually invited.",
    kicker: "Birthday celebration",
    title: "Mama Funke at 70",
    when: "Sunday 7 March 2027",
    venue: "Oriental Hotel, Lekki",
    design: { theme: "terracotta", font: "cormorant" },
  },
  {
    name: "Burials & remembrance",
    text: "A calm, respectful card and an orderly gate on a day when the family should not be counting chairs.",
    kicker: "Celebrating the life of",
    title: "Chief Adewale Okonkwo",
    when: "Friday 15 January 2027",
    venue: "St. Paul's Cathedral, Ibadan",
    design: { theme: "midnight", font: "cormorant" },
  },
  {
    name: "Conferences & launches",
    text: "Speakers, sponsors, press and attendees, each group marked, each badge collected once.",
    kicker: "You're invited to",
    title: "Lagos Fintech Summit",
    when: "Thursday 4 February 2027",
    venue: "Landmark Centre, Lagos",
    design: { theme: "emerald", font: "modern" },
  },
  {
    name: "Parties",
    text: "Owambe, house-warming or end-of-year dinner. One list, one gate, no gate-crashers.",
    kicker: "You're invited to",
    title: "Tobi's Owambe",
    when: "Saturday 19 December 2026",
    venue: "Ikoyi Club, Lagos",
    design: { theme: "blush", font: "modern" },
  },
];

function Card({ r, className }: { r: Row; className?: string }) {
  return (
    <InviteCardFace
      design={{ ...DEFAULT_DESIGN, ...r.design }}
      kicker={r.kicker}
      title={r.title}
      guestName="Adaeze"
      when={r.when}
      venue={r.venue}
      className={className}
    />
  );
}

/**
 * Kinds of event as rows; pointing at (or tabbing to) a row shows its sample invite in one frame beside
 * the list. On touch screens each row shows its card inline instead.
 */
export function EventIndex() {
  const [active, setActive] = useState<number | null>(null);
  const shown = active ?? 0;
  return (
    <div className="relative grid gap-10 lg:grid-cols-12">
      <ul className="lg:col-span-7" onMouseLeave={() => setActive(null)}>
        {ROWS.map((r, i) => {
          const dim = active !== null && active !== i;
          return (
            <li key={r.name} data-reveal style={{ "--d": i } as React.CSSProperties}>
              <Link
                href="/signup"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={`group block rounded-2xl py-5 transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  dim ? "lg:opacity-40" : ""
                }`}
              >
                <span className="flex items-baseline justify-between gap-6">
                  <span className="font-serif text-[2rem] leading-tight tracking-tight sm:text-5xl">{r.name}</span>
                  <span className="hidden shrink-0 text-[15px] font-medium transition-transform duration-200 group-hover:translate-x-1 sm:inline">
                    Start one →
                  </span>
                </span>
                <span className="mt-2 block max-w-[52ch] text-[17px] leading-relaxed text-ink/80">{r.text}</span>
                <span className="mt-5 block w-[62%] max-w-[260px] lg:hidden">
                  <Card r={r} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="hidden lg:col-span-4 lg:col-start-9 lg:block" aria-hidden>
        <div className="sticky top-28">
          <div key={shown} className="animate-[cardIn_320ms_cubic-bezier(0.22,1,0.36,1)]">
            <Card r={ROWS[shown]} className="-rotate-2" />
          </div>
          <p className="mt-4 text-center text-[15px] text-ink/70">{ROWS[shown].name}: a sample card</p>
        </div>
      </div>
    </div>
  );
}
