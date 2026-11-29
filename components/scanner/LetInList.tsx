"use client";

import { useCallback, useEffect, useState } from "react";
import { formatCheckinTime } from "@/lib/format";
import type { EntryRow } from "@/lib/types";

/**
 * Read only: everyone let in at this event so far (by any usher), newest first. Ushers can check who came in,
 * but nothing here changes anything. Refreshes every 15 seconds while open.
 */
export function LetInList({ eventQuery }: { eventQuery: string }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<EntryRow[] | null>(null);
  const [offline, setOffline] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(`/api/checkin/recent?q=${encodeURIComponent(q.trim())}${eventQuery}`, { cache: "no-store", signal });
        if (res.ok) {
          setRows((await res.json()).entries);
          setOffline(false);
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") setOffline(true);
      }
    },
    [q, eventQuery],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => void load(ctrl.signal), q ? 250 : 0);
    const every = setInterval(() => void load(), 15_000);
    return () => {
      clearTimeout(t);
      clearInterval(every);
      ctrl.abort();
    };
  }, [load, q]);

  return (
    <div className="absolute inset-0 overflow-y-auto bg-zinc-950 p-4">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Find a name or usher…"
        className="w-full rounded-xl bg-white px-4 py-4 text-lg text-black outline-none"
      />
      <p className="mt-2 text-sm text-white/50">
        Everyone let in so far, newest first. View only.{offline ? " Offline: showing the last list." : ""}
      </p>

      {rows === null ? (
        <p className="py-8 text-center text-white/60">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-white/60">{q.trim() ? "Nobody by that name has come in." : "Nobody has been let in yet."}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-900 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{r.guest_name}</p>
                <p className="text-sm text-white/60">
                  {r.people === 1 ? "1 person" : `${r.people} people`}
                  {r.seats > 1 ? ` · ${r.seats_in} of ${r.seats} in` : ""}
                  {r.table_no ? ` · Table ${r.table_no}` : ""}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold tabular-nums">{formatCheckinTime(r.at)}</p>
                <p className="max-w-[8rem] truncate text-sm text-white/60">{r.by}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
