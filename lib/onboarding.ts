import "server-only";
import { sql } from "./db";

/** What this account has done so far, for the getting-started checklist (events it owns or helps with). */
export type Progress = {
  events: number;
  firstEventId: number | null;
  designedCard: boolean;
  guests: number;
  ushers: number;
  checkins: number;
};

export async function onboardingProgress(organiserId: number): Promise<Progress> {
  const [r] = await sql<Progress[]>`
    WITH mine AS (
      SELECT e.id, e.card_design, e.created_at FROM events e
      WHERE e.organiser_id = ${organiserId}
         OR EXISTS (SELECT 1 FROM event_helpers h WHERE h.event_id = e.id AND h.organiser_id = ${organiserId})
    )
    SELECT
      (SELECT count(*)::int FROM mine) AS events,
      (SELECT id FROM mine ORDER BY created_at LIMIT 1) AS "firstEventId",
      EXISTS (SELECT 1 FROM mine WHERE card_design <> '{}'::jsonb) AS "designedCard",
      (SELECT count(*)::int FROM guests g WHERE g.event_id IN (SELECT id FROM mine)) AS guests,
      (SELECT count(*)::int FROM ushers u WHERE u.event_id IN (SELECT id FROM mine)) AS ushers,
      (SELECT count(checked_in_at)::int FROM guests g WHERE g.event_id IN (SELECT id FROM mine)) AS checkins`;
  return r;
}
