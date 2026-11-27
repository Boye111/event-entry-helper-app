"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { card } from "./styles";

export type Step = { title: string; text: string; done: boolean; href: string | null; action: string };

/**
 * Getting-started checklist on the events page. Each step ticks itself off from real data.
 * Hiding it is remembered on the account; Settings > Help brings it back.
 */
export function GettingStarted({ steps, welcome, name }: { steps: Step[]; welcome: boolean; name: string }) {
  const router = useRouter();
  const [hiding, setHiding] = useState(false);
  const done = steps.filter((s) => s.done).length;
  const next = steps.findIndex((s) => !s.done);
  const pct = Math.round((done / steps.length) * 100);

  async function hide() {
    setHiding(true);
    await fetch("/api/org/account/prefs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guideHidden: true }),
    }).catch(() => null);
    router.refresh();
  }

  return (
    <section className={`${card} overflow-hidden`} aria-labelledby="gs-title">
      <div className="flex flex-wrap items-start gap-3 bg-blush/60 px-5 py-4">
        <div className="mr-auto">
          <h2 id="gs-title" className="font-serif text-2xl">
            {welcome ? `Welcome, ${name}!` : "Getting started"}
          </h2>
          <p className="mt-0.5 text-sm text-ink/70">
            {done === steps.length
              ? "You're ready for the day. You can hide this guide now."
              : `${done} of ${steps.length} done. Follow these steps to get your first event ready.`}
          </p>
        </div>
        <button type="button" onClick={hide} disabled={hiding} className="rounded-lg px-3 py-1.5 text-sm text-ink/70 hover:bg-ink/5">
          {hiding ? "Hiding…" : "Hide guide"}
        </button>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full bg-sage transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ol className="divide-y divide-ink/5">
        {steps.map((s, i) => (
          <li key={s.title} className={`flex items-start gap-3 px-5 py-4 ${i === next ? "bg-gold/5" : ""}`}>
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                s.done ? "bg-sage text-white" : i === next ? "bg-ink text-on-ink" : "bg-ink/10 text-ink/60"
              }`}
              aria-hidden
            >
              {s.done ? (
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M3 8.5l3 3 7-7.5" />
                </svg>
              ) : (
                i + 1
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`font-medium ${s.done ? "text-ink/55 line-through decoration-ink/30" : ""}`}>
                {s.title}
                <span className="sr-only">{s.done ? " (done)" : ""}</span>
              </p>
              {!s.done && <p className="mt-0.5 text-sm text-ink/65">{s.text}</p>}
            </div>
            {!s.done && s.href && (
              <Link
                href={s.href}
                className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold ${i === next ? "bg-ink text-on-ink" : "ring-1 ring-ink/15 hover:bg-ink/5"}`}
              >
                {s.action}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
