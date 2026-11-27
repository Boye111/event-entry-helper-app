import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

/**
 * Layout for login, sign-up and password pages: a photograph beside the form on wide screens, a short
 * photo band above it on phones. `photo` is a file in public/landing.
 */
export function AuthShell({
  title,
  intro,
  children,
  photo = "couple-traditional.jpg",
  photoAlt = "A bride in purple gele smiling while the groom looks at her",
  photoPosition = "50% 25%",
  steps,
}: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  photo?: string;
  photoAlt?: string;
  /** CSS object-position: which part of the photo stays in view in the short band on phones. */
  photoPosition?: string;
  /** Short "what happens next" list shown under the form. */
  steps?: string[];
}) {
  return (
    <div className="grid min-h-dvh bg-ivory lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative h-44 overflow-hidden sm:h-56 lg:sticky lg:top-0 lg:h-dvh">
        <Image src={`/landing/${photo}`} alt={photoAlt} fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" style={{ objectPosition: photoPosition }} />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-[#131110]/45 px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md sm:px-8">
          <Link href="/" aria-label="Back to the home page">
            <Logo textClass="text-white" markClass="h-7 w-7 text-white" ring="#e9cf9f" />
          </Link>
          <ThemeToggle className="!text-white !ring-white/40 hover:!bg-white/15 lg:hidden" />
        </div>
      </div>
      <main className="relative flex items-start justify-center px-5 py-10 sm:px-8 lg:items-center lg:py-16">
        {/* Wrapped: ThemeToggle's own inline-flex would beat a "hidden" class on it */}
        <div className="absolute right-6 top-6 hidden lg:block">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md">
          <h1 className="font-serif text-4xl leading-tight tracking-tight">{title}</h1>
          {intro && <div className="mt-3 text-[17px] leading-relaxed text-ink/75">{intro}</div>}
          <div className="mt-8">{children}</div>
          {steps && steps.length > 0 && (
            <div className="mt-10 rounded-2xl bg-blush/60 p-5">
              <p className="font-semibold">What happens next</p>
              <ol className="mt-3 space-y-2.5">
                {steps.map((s, i) => (
                  <li key={s} className="flex gap-3 text-[15px] leading-snug">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-[13px] font-semibold text-gold">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
