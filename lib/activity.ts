import "server-only";
import type { ActiveSession } from "./auth";
import { sql } from "./db";

/**
 * Activity log: who did what. Writing never fails the action it records (errors are only logged).
 * Names are copied in, so the log still reads well after an account or event is deleted.
 */
export type Actor = { kind: "super" | "organiser" | "usher" | "system"; id: number | null; name: string };

export function actorOf(s: ActiveSession): Actor {
  if (s.role === "super") return { kind: "super", id: null, name: "Super admin" };
  if (s.role === "usher") return { kind: "usher", id: s.usherId ?? null, name: s.name };
  return { kind: "organiser", id: s.organiserId ?? null, name: s.name };
}

export async function logActivity(
  who: ActiveSession | Actor,
  action: string,
  opts: { event?: { id: number; name: string } | null; detail?: string | null } = {},
): Promise<void> {
  const a = "kind" in who ? who : actorOf(who);
  try {
    await sql`
      INSERT INTO activity_log (actor_kind, actor_id, actor_name, event_id, event_name, action, detail)
      VALUES (${a.kind}, ${a.id}, ${a.name}, ${opts.event?.id ?? null}, ${opts.event?.name ?? null}, ${action},
              ${opts.detail?.slice(0, 500) ?? null})`;
  } catch (e) {
    console.error("activity log write failed", e);
  }
}

export type Activity = {
  id: string;
  at: string;
  actor_kind: Actor["kind"];
  actor_name: string;
  event_id: number | null;
  event_name: string | null;
  action: string;
  detail: string | null;
};

/** Newest first. `eventId` = one event's log; null = everything (super admin). */
export async function listActivity(eventId: number | null, limit = 100): Promise<Activity[]> {
  return sql<Activity[]>`
    SELECT id::text, at, actor_kind, actor_name, event_id, event_name, action, detail
    FROM activity_log
    WHERE ${eventId === null ? sql`true` : sql`event_id = ${eventId}`}
    ORDER BY at DESC, id DESC
    LIMIT ${limit}`;
}
