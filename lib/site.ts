/** Product name shown in the UI and page titles. Change it here to rename the app everywhere. */
export const APP_NAME = "Ospiti";

/** One-line description used in page titles, emails and the landing page. */
export const APP_TAGLINE = "Beautiful invitations. One-scan entry. Happy guests.";

// Client-safe helpers. The site address itself is decided on the server (lib/siteUrl.ts) and handed
// to client components through <SiteUrlProvider> / useSiteUrl().

export function joinInvite(base: string, code: string): string {
  return `${base}/invite/${code}`;
}

export function joinUsher(base: string, token: string): string {
  return `${base}/scan/join/${token}`;
}

/** True when links would point at this computer only (they won't open on guests' phones). */
export function isLocalUrl(url: string): boolean {
  return /\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.|10\.)/.test(url);
}

export function joinSignup(base: string, token: string): string {
  return `${base}/signup/${token}`;
}

/** Only same-site paths after login (stops /login?next=https://evil.example). */
export function safeNext(next: string | null | undefined): string | undefined {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : undefined;
}
