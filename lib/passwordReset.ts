import "server-only";
import { createHash } from "node:crypto";
import { customAlphabet } from "nanoid";
import { CODE_ALPHABET } from "./codes";
import { sql } from "./db";

/** 32 chars from a 31-char alphabet: unguessable. Only its SHA-256 is stored, so a DB leak can't be used. */
const newToken = customAlphabet(CODE_ALPHABET, 32);
const TOKEN_RE = new RegExp(`^[${CODE_ALPHABET}]{32}$`);
export const RESET_MINUTES = 60;

const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export function isResetTokenShape(t: string): boolean {
  return TOKEN_RE.test(t);
}

/** New one-time link for this account. Earlier unused links for the account stop working. */
export async function createReset(organiserId: number): Promise<string> {
  const token = newToken();
  await sql.begin(async (tx) => {
    await tx`UPDATE password_resets SET used_at = now() WHERE organiser_id = ${organiserId} AND used_at IS NULL`;
    await tx`
      INSERT INTO password_resets (organiser_id, token_hash, expires_at)
      VALUES (${organiserId}, ${hash(token)}, now() + make_interval(mins => ${RESET_MINUTES}))`;
  });
  return token;
}

/** Recent links for one account (to stop someone flooding a person's inbox). */
export async function recentResets(organiserId: number, minutes: number): Promise<number> {
  const [r] = await sql<{ n: number }[]>`
    SELECT count(*)::int AS n FROM password_resets
    WHERE organiser_id = ${organiserId} AND created_at > now() - make_interval(mins => ${minutes})`;
  return r?.n ?? 0;
}

/** The account a still-usable link belongs to (for the reset page), or null. */
export async function resetAccount(token: string): Promise<{ username: string } | null> {
  if (!isResetTokenShape(token)) return null;
  const rows = await sql<{ username: string }[]>`
    SELECT o.username FROM password_resets r JOIN organisers o ON o.id = r.organiser_id
    WHERE r.token_hash = ${hash(token)} AND r.used_at IS NULL AND r.expires_at > now() AND o.active`;
  return rows[0] ?? null;
}

/**
 * Uses the link (conditional UPDATE: works once, even if clicked twice at the same moment) and sets
 * the new password. Bumps the account version, which logs out every other phone and browser.
 */
export async function consumeReset(token: string, passwordHash: string): Promise<{ id: number; username: string; version: number } | null> {
  if (!isResetTokenShape(token)) return null;
  return sql.begin(async (tx) => {
    const [r] = await tx<{ organiser_id: number }[]>`
      UPDATE password_resets SET used_at = now()
      WHERE token_hash = ${hash(token)} AND used_at IS NULL AND expires_at > now()
      RETURNING organiser_id`;
    if (!r) return null;
    const [o] = await tx<{ id: number; username: string; version: number }[]>`
      UPDATE organisers SET password_hash = ${passwordHash}, version = version + 1
      WHERE id = ${r.organiser_id} AND active
      RETURNING id, username, version`;
    return o ?? null;
  });
}
