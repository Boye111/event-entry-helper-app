"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

// The owner asked for a see-through dark bar over the hero (the one sticky bar on the page).
const BAR_DARK = "bg-[#131110]/45 text-white backdrop-blur-md"; // taste-skill-ignore
const BAR_SOLID = "bg-ivory/95 text-ink shadow-[0_1px_0_rgba(0,0,0,0.06)] backdrop-blur-md"; // taste-skill-ignore

const LINKS = [
  ["#how", "How it works"],
  ["#design", "Invite cards"],
  ["#events", "Events"],
  ["#faq", "Questions"],
] as const;

/**
 * Top bar of the public pages. Over the hero photo it is a dark see-through bar with light text;
 * once the page scrolls it turns into a solid bar in the page colours. On phones the page links fold into a menu; Log in and Sign up always stay on the bar.
 */
export function SiteNav({ overHero = true }: { overHero?: boolean }) {
  const [solid, setSolid] = useState(!overHero);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!overHero) return;
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overHero]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const light = !solid && !open; // light text on the dark see-through bar
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] transition-colors duration-300 ${light ? BAR_DARK : BAR_SOLID}`}
    >
      <nav className="mx-auto flex h-16 max-w-[90rem] items-center gap-1 px-4 sm:gap-2 sm:px-8" aria-label="Main">
        <Link href="/" className="mr-auto rounded-md focus-visible:outline-2 focus-visible:outline-offset-4" onClick={() => setOpen(false)}>
          <Logo textClass={light ? "text-white" : ""} markClass={`h-7 w-7 ${light ? "text-white" : "text-ink"}`} ring={light ? "#e9cf9f" : undefined} />
        </Link>
        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map(([href, label]) => (
            <li key={href}>
              <a href={href} className={`rounded-full px-3.5 py-2 text-[15px] transition ${light ? "hover:bg-white/15" : "hover:bg-ink/5"}`}>
                {label}
              </a>
            </li>
          ))}
        </ul>
        {/* Wrapped: the toggle's own inline-flex would beat `hidden`. On phones it lives in the menu. */}
        <span className="ml-1 hidden sm:inline-flex">
          <ThemeToggle className={light ? "!text-white !ring-white/40 hover:!bg-white/15" : ""} />
        </span>
        <Link
          href="/login"
          className={`inline-flex shrink-0 rounded-full px-2.5 py-2 text-[15px] font-medium transition sm:px-4 ${light ? "hover:bg-white/15" : "hover:bg-ink/5"}`}
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className={`shrink-0 rounded-full px-3.5 py-2.5 text-[15px] font-semibold transition active:scale-[0.97] sm:px-5 ${
            light ? "bg-white text-[#2b2622] hover:bg-[#f3e3dc]" : "bg-ink text-on-ink hover:opacity-90"
          }`}
        >
          Sign up
        </Link>
        <button
          type="button"
          className={`ml-1 inline-flex h-10 w-10 items-center justify-center rounded-full lg:hidden ${light ? "hover:bg-white/15" : "hover:bg-ink/5"}`}
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>
      {open && (
        <div id="site-menu" className="bg-ivory px-5 pb-6 pt-2 lg:hidden">
          <ul className="space-y-1">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <a href={href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-lg hover:bg-ink/5">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center gap-3">
            <ThemeToggle />
          </div>
        </div>
      )}
    </header>
  );
}
