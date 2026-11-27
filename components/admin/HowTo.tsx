"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { guide } from "@/lib/guides";

/**
 * "How this works" panel at the top of a screen: the steps for what you do here. Open the first time,
 * then remembers (on this device) whether you closed it.
 */
export function HowTo({ id, extra }: { id: string; extra?: React.ReactNode }) {
  const g = guide(id);
  const key = `howto:${id}`;
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      setOpen(localStorage.getItem(key) !== "closed");
    } catch {
      setOpen(true);
    }
  }, [key]);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(key, next ? "open" : "closed");
    } catch {}
  };
  if (open === null) return null; // avoid a flash before we know

  return (
    <div className="rounded-2xl bg-blush/50 ring-1 ring-gold/20">
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-bold text-gold" aria-hidden>
          ?
        </span>
        <span className="mr-auto">
          <span className="block text-sm font-semibold">How this works: {g.title.toLowerCase()}</span>
          {!open && <span className="block text-xs text-ink/60">{g.summary}</span>}
        </span>
        <span className="text-sm text-ink/60">{open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <div className="px-4 pb-4">
          <ol className="space-y-2">
            {g.steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-sm leading-snug">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-gold">
                  {i + 1}
                </span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
          {g.tip && <p className="mt-3 text-sm text-ink/70">Tip: {g.tip}</p>}
          {extra}
          <Link href={`/dashboard/help#${g.id}`} className="mt-3 inline-block text-sm font-medium underline underline-offset-4">
            All guides
          </Link>
        </div>
      )}
    </div>
  );
}
