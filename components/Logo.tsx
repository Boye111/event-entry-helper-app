import { APP_NAME } from "@/lib/site";

/**
 * The mark ("Ring and code"): a gold ring framing a QR corner, the invitation and the gate in one sign.
 * The ring is gold (`ring`, default the theme's gold); the code inside takes the text colour (currentColor),
 * so set it with a text class: text-ink on light, text-white on dark photos.
 * Files for print, social and icons live in public/brand (see its README).
 */
export function LogoMark({
  className = "h-7 w-7 text-ink",
  ring = "var(--gold)",
  title,
}: {
  className?: string;
  ring?: string;
  title?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <circle cx="32" cy="32" r="26" fill="none" stroke={ring} strokeWidth="5" />
      <rect x="20" y="20" width="14" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <rect x="24.5" y="24.5" width="5" height="5" fill="currentColor" />
      <rect x="38" y="20" width="6" height="6" fill="currentColor" />
      <rect x="38" y="38" width="6" height="6" fill="currentColor" />
      <rect x="20" y="38" width="6" height="6" fill="currentColor" />
      <rect x="29" y="38" width="5" height="5" fill={ring} />
    </svg>
  );
}

/** Mark + name, used in every header. */
export function Logo({
  className = "",
  markClass,
  ring,
  textClass = "",
}: {
  className?: string;
  markClass?: string;
  ring?: string;
  textClass?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className={markClass ?? "h-7 w-7 text-ink"} ring={ring} />
      <span className={`font-serif text-2xl italic leading-none tracking-tight ${textClass}`}>{APP_NAME}</span>
    </span>
  );
}
