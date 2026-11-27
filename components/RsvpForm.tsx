"use client";

import { useState } from "react";

type Answer = { status: "yes" | "no"; count: number; note: string };

/**
 * "Will you be there?" on the guest's invite page. Saves the answer only; checking in happens at the gate.
 * Colours come from the page (the event's card design), so it uses currentColor and soft fills.
 */
export function RsvpForm({
  code,
  seats,
  initial,
}: {
  code: string;
  seats: number;
  initial: { status: "yes" | "no" | null; count: number | null; note: string | null };
}) {
  const [saved, setSaved] = useState<Answer | null>(
    initial.status ? { status: initial.status, count: initial.count ?? seats, note: initial.note ?? "" } : null,
  );
  const [editing, setEditing] = useState(!initial.status);
  const [status, setStatus] = useState<"yes" | "no" | null>(initial.status);
  const [count, setCount] = useState(initial.count && initial.count > 0 ? initial.count : seats);
  const [note, setNote] = useState(initial.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!status) return setError("Please choose an answer.");
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/rsvp/${code}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, count: status === "yes" ? count : 0, note }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError(data?.error || "Couldn't send your answer. Check your internet and try again.");
    setSaved({ status, count: data.rsvp.count ?? count, note });
    setEditing(false);
  }

  const pill = (on: boolean) =>
    `flex-1 rounded-full px-4 py-3 text-[15px] font-semibold transition active:scale-[0.98] ${
      on ? "bg-[var(--ink)] text-[var(--on-ink,#fff)]" : "bg-current/5 ring-1 ring-current/20 hover:bg-current/10"
    }`;

  if (saved && !editing) {
    return (
      <div className="rounded-2xl bg-current/5 p-5 text-left" role="status">
        <p className="font-semibold">
          {saved.status === "yes"
            ? `Thank you! You said you're coming${seats > 1 ? ` (${saved.count} ${saved.count === 1 ? "person" : "people"})` : ""}.`
            : "Thank you for letting the hosts know you can't make it."}
        </p>
        {saved.note && <p className="mt-1 text-sm italic opacity-80">“{saved.note}”</p>}
        <button type="button" onClick={() => setEditing(true)} className="mt-3 text-sm font-medium underline underline-offset-4">
          Change my answer
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-current/5 p-5 text-left">
      <p className="font-semibold">Will you be there?</p>
      <p className="mt-0.5 text-sm opacity-75">Let the hosts know. You can change your answer later.</p>
      <div className="mt-4 flex gap-2" role="radiogroup" aria-label="Your answer">
        <button type="button" role="radio" aria-checked={status === "yes"} className={pill(status === "yes")} onClick={() => setStatus("yes")}>
          Yes, I&apos;ll be there
        </button>
        <button type="button" role="radio" aria-checked={status === "no"} className={pill(status === "no")} onClick={() => setStatus("no")}>
          Sorry, I can&apos;t
        </button>
      </div>
      {status === "yes" && seats > 1 && (
        <label className="mt-4 block text-sm font-medium">
          How many of you are coming? <span className="font-normal opacity-70">(this invite admits {seats})</span>
          <select
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="mt-1.5 block w-full rounded-xl bg-white/80 px-3 py-3 text-[15px] text-[#2b2622] outline-none ring-1 ring-black/10"
          >
            {Array.from({ length: seats }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "person" : "people"}
              </option>
            ))}
          </select>
        </label>
      )}
      {status && (
        <label className="mt-4 block text-sm font-medium">
          A message for the hosts <span className="font-normal opacity-70">(optional)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            rows={2}
            className="mt-1.5 block w-full rounded-xl bg-white/80 px-3 py-2.5 text-[15px] text-[#2b2622] outline-none ring-1 ring-black/10"
          />
        </label>
      )}
      {error && <p className="mt-3 rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800">{error}</p>}
      <button
        disabled={busy || !status}
        className="mt-4 w-full rounded-full bg-[var(--ink)] py-3.5 text-[15px] font-semibold text-[var(--on-ink,#fff)] transition hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Sending…" : "Send my answer"}
      </button>
    </form>
  );
}
