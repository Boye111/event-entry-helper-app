import "server-only";

/**
 * True on the staging copy of the app: every Vercel "Preview" deployment (any branch that isn't `main`),
 * or anywhere APP_ENV=staging is set (e.g. a local run against the staging database).
 * Staging shows a "STAGING" label, asks search engines not to index it, and builds links to itself.
 */
export function isStaging(): boolean {
  return process.env.APP_ENV === "staging" || process.env.VERCEL_ENV === "preview";
}
