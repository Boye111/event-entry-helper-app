import { APP_NAME } from "@/lib/site";

/**
 * The mark: a ring (the "O" of Ospiti, and a wedding ring) with a small four-point spark where the stone
 * would sit. Gold by default; pass a class to recolour (e.g. text-current).
 */
export function LogoMark({ className = "h-7 w-7 text-gold", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <circle cx="16" cy="18.5" r="10" fill="none" stroke="currentColor" strokeWidth="2.6" />
      <path d="M16 1.5c.5 3 1.9 4.4 4.9 4.9-3 .5-4.4 1.9-4.9 4.9-.5-3-1.9-4.4-4.9-4.9 3-.5 4.4-1.9 4.9-4.9z" fill="currentColor" />
    </svg>
  );
}

/** Mark + name, used in every header. */
export function Logo({ className = "", markClass, textClass = "" }: { className?: string; markClass?: string; textClass?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className={markClass ?? "h-7 w-7 text-gold"} />
      <span className={`font-serif text-2xl italic leading-none tracking-tight ${textClass}`}>{APP_NAME}</span>
    </span>
  );
}
