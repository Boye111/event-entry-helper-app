import type { Activity } from "@/lib/activity";
import { formatCheckinTime } from "@/lib/format";
import { card } from "./styles";

/** Who did what, newest first. `showEvent` adds the event name (super admin's all-events log). */
export function ActivityList({ items, showEvent = false, empty = "Nothing yet." }: { items: Activity[]; showEvent?: boolean; empty?: string }) {
  if (!items.length) return <p className={`${card} p-5 text-sm text-ink/60`}>{empty}</p>;
  return (
    <ol className={`${card} divide-y divide-ink/5`}>
      {items.map((a) => (
        <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-3 text-sm">
          <span className="w-full shrink-0 text-xs tabular-nums text-ink/55 sm:w-40">{formatCheckinTime(a.at)}</span>
          <span className="min-w-0 flex-1">
            <b>{a.actor_kind === "super" ? "App owner" : a.actor_name}</b> {a.action}
            {a.detail && <span className="text-ink/70">: {a.detail}</span>}
            {showEvent && a.event_name && <span className="text-ink/55"> · {a.event_name}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
