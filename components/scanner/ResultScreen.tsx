"use client";

import { useEffect } from "react";
import { formatCheckinTime, plural } from "@/lib/format";
import type { CheckinResult, Entry } from "@/lib/types";

export type ScanOutcome = CheckinResult | { status: "error"; message: string };

const AUTO_DISMISS_MS = 3500;

type Props = {
  result: ScanOutcome;
  onNext: () => void;
  /** "choose" screen: the usher picked how many of the invite's people are entering now. */
  onChoose: (people: number) => void;
};

export function ResultScreen({ result, onNext, onChoose }: Props) {
  // Green auto-resumes so a busy gate keeps moving; red/yellow wait for a tap so the usher reads them.
  useEffect(() => {
    if (result.status !== "admitted") return;
    const t = setTimeout(onNext, AUTO_DISMISS_MS);
    return () => clearTimeout(t);
  }, [result, onNext]);

  let bg = "bg-red-600";
  let icon = "✕";
  let title = "";
  let body: React.ReactNode = null;

  switch (result.status) {
    case "admitted": {
      const g = result.guest;
      bg = "bg-green-600";
      icon = "✓";
      title = "ADMIT";
      body = (
        <>
          <p className="text-4xl font-bold mt-2 break-words">{g.name}</p>
          <p className="mt-6 inline-block rounded-2xl bg-white/20 px-6 py-3 text-3xl font-extrabold">
            Give {plural(result.people, "wristband")}
          </p>
          {g.seats > 1 && (
            <p className="mt-4 text-xl font-semibold">
              {g.seats_in} of {g.seats} now in
              {g.seats_in < g.seats ? ` · ${g.seats - g.seats_in} still to come` : " · everyone on this invite"}
            </p>
          )}
          {(g.side || g.table_no) && (
            <p className="mt-4 text-xl opacity-90">
              {[g.side && cap(g.side), g.table_no && `Table ${g.table_no}`].filter(Boolean).join(" · ")}
            </p>
          )}
        </>
      );
      break;
    }
    case "choose": {
      const g = result.guest;
      bg = "bg-sky-700";
      icon = "?";
      title = "HOW MANY NOW?";
      const counts = Array.from({ length: result.remaining }, (_, i) => i + 1);
      body = (
        <>
          <p className="text-4xl font-bold mt-2 break-words">{g.name}</p>
          <p className="mt-4 text-xl">
            Invite for {g.seats} · <b>{result.remaining} still to come</b>
          </p>
          {result.changed && (
            <p className="mt-3 rounded-xl bg-white/15 px-4 py-2 text-lg font-semibold">
              Another usher just let some of them in. Only {result.remaining} left now.
            </p>
          )}
          <EntryList entries={result.entries} label="Already in" />
          <p className="mt-6 text-lg">How many of them are at the gate now?</p>
          <div className={`mt-3 grid gap-3 ${counts.length > 4 ? "grid-cols-4" : counts.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
            {counts.map((n) => (
              <button
                key={n}
                onClick={() => onChoose(n)}
                className={`rounded-2xl bg-white py-4 text-2xl font-extrabold text-sky-800 active:scale-[0.97] ${
                  n === result.remaining && counts.length > 1 && counts.length <= 4 && counts.length % 2 === 1 ? "col-span-2" : ""
                }`}
              >
                {n === result.remaining && n > 1 ? `All ${n}` : n}
              </button>
            ))}
          </div>
        </>
      );
      break;
    }
    case "already_used": {
      const g = result.guest;
      title = "ALREADY USED";
      body = (
        <>
          <p className="text-4xl font-bold mt-2 break-words">{g.name}</p>
          {g.seats > 1 && result.entries.length > 0 ? (
            <>
              <p className="mt-6 text-2xl font-semibold">All {g.seats} people on this invite are already in.</p>
              <EntryList entries={result.entries} label="Let in" />
            </>
          ) : (
            <p className="mt-6 text-2xl">
              Checked in at <b>{formatCheckinTime(result.checkedInAt)}</b>
              <br />
              by <b>{result.checkedInBy}</b>
            </p>
          )}
          <p className="mt-6 text-lg opacity-90">Do not admit. Send to the organiser if there is a problem.</p>
        </>
      );
      break;
    }
    case "invalid":
      bg = "bg-amber-500 text-black";
      icon = "?";
      title = "NOT RECOGNISED";
      body = <p className="mt-4 text-2xl">This code is not on the guest list.</p>;
      break;
    case "wrong_event":
      bg = "bg-amber-500 text-black";
      icon = "!";
      title = "WRONG EVENT";
      body = <p className="mt-4 text-2xl">This invite is for a different event. Do not admit.</p>;
      break;
    case "error":
      bg = "bg-zinc-800";
      icon = "!";
      title = "TRY AGAIN";
      body = <p className="mt-4 text-2xl">{result.message}</p>;
      break;
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center text-white ${bg}`}
      role="alert"
      aria-live="assertive"
      onClick={result.status === "choose" ? undefined : onNext}
    >
      <div className="flex max-h-full w-full flex-col items-center overflow-y-auto pb-28 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <div className={`${result.status === "choose" ? "text-6xl" : "text-8xl"} font-black leading-none`}>{icon}</div>
        <h2 className={`mt-4 ${result.status === "choose" ? "text-4xl" : "text-5xl"} font-black tracking-tight`}>{title}</h2>
        <div className="w-full max-w-md">{body}</div>
      </div>
      <button
        onClick={onNext}
        className={`absolute bottom-8 left-6 right-6 rounded-2xl py-5 text-2xl font-bold active:scale-[0.99] ${
          result.status === "choose" ? "bg-white/15 text-white ring-2 ring-white/50" : "bg-white text-black"
        }`}
      >
        {result.status === "choose" ? "Cancel" : "Scan next"}
      </button>
      {result.status === "admitted" && (
        <div
          className="absolute bottom-0 left-0 h-2 bg-white/70"
          style={{ animation: `shrink ${AUTO_DISMISS_MS}ms linear forwards` }}
        />
      )}
      <style>{`@keyframes shrink { from { width: 100% } to { width: 0 } }`}</style>
    </div>
  );
}

function EntryList({ entries, label }: { entries: Entry[]; label: string }) {
  if (entries.length === 0) return null;
  return (
    <ul className="mx-auto mt-4 w-fit space-y-1 text-left text-lg">
      {entries.slice(0, 4).map((e, i) => (
        <li key={i}>
          {label}: <b>{e.people}</b> at <b>{formatCheckinTime(e.at)}</b> by {e.by}
        </li>
      ))}
      {entries.length > 4 && <li className="opacity-80">…and {entries.length - 4} more</li>}
    </ul>
  );
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
