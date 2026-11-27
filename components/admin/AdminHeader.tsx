"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useSiteUrl } from "@/components/SiteUrl";
import { getThemeChoice, setThemeChoice, type ThemeChoice } from "@/lib/theme";
import { initials, useAccount } from "./AccountContext";
import { startTour, TourHost } from "./Tour";

/** Who is looking: an account (organiser or helper) or the super admin. Changes the links in the bar. */
export type Viewer = "organiser" | "super";

async function logout(to: string) {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
  window.location.href = to;
}

/**
 * Top bar for organiser, helper and super admin pages. Pass `event` on pages inside one event to show its tabs.
 * Accounts get a menu (settings, help, theme, log out) and, until their profile is complete, a reminder.
 * The super admin opens event pages to help; for them "home" is /admin.
 */
export function AdminHeader({ event, viewer = "organiser" }: { event?: { id: number; name: string }; viewer?: Viewer }) {
  const path = usePathname();
  const home = viewer === "super" ? "/admin" : "/dashboard";
  const base = event ? `/dashboard/events/${event.id}` : "";
  const tabs = event
    ? [
        [base, "Guests"],
        [`${base}/card`, "Invite card"],
        [`${base}/ushers`, "Ushers"],
        [`${base}/team`, "Team"],
        [`${base}/details`, "Details"],
        [`/scan?event=${event.id}`, "Scanner"],
      ]
    : [];

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-surface/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5">
        <Link href={home} className="mr-auto min-w-0">
          <span className="flex items-center gap-2">
            <Logo markClass="h-6 w-6 text-gold" textClass="text-xl" />
            {viewer === "super" && <span className="ml-1 rounded-full bg-gold/15 px-2 py-0.5 text-xs font-semibold text-gold">Super admin</span>}
          </span>
          {event && <span className="mt-0.5 block truncate text-xs text-ink/60">{event.name}</span>}
        </Link>
        {viewer === "super" ? (
          <>
            <ThemeToggle />
            <button onClick={() => logout("/admin/login")} className="rounded-lg px-3 py-2 text-sm text-ink/70 hover:bg-ink/5">
              Log out
            </button>
          </>
        ) : (
          <>
            <Link
              href="/dashboard/help"
              data-tour="help"
              className="hidden h-10 items-center rounded-full px-3 text-sm text-ink/70 hover:bg-ink/5 sm:inline-flex"
            >
              Help
            </Link>
            <UserMenu />
          </>
        )}
      </div>
      {event && (
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none]" data-tour="event-tabs">
          <Link href={home} className="shrink-0 rounded-lg px-3 py-2 text-sm text-ink/60 hover:bg-ink/5">
            {viewer === "super" ? "← Super admin" : "← Events"}
          </Link>
          {tabs.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              data-tour={`tab-${label.split(" ").pop()!.toLowerCase()}`}
              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${path === href ? "bg-ink text-on-ink" : "hover:bg-ink/5"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      {viewer === "organiser" && <ProfileReminder />}
      {viewer === "organiser" && <VerifyEmailReminder />}
      {viewer === "organiser" && (
        <Suspense fallback={null}>
          <TourHost />
        </Suspense>
      )}
      <WrongSiteUrlBanner />
    </header>
  );
}

/** Avatar button with a small menu: who you are, settings, help, theme, log out. */
function UserMenu() {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeChoice>("system");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setTheme(getThemeChoice()), [open]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const name = account?.displayName ?? "Account";
  const item = "flex w-full items-center rounded-lg px-3 py-2.5 text-left text-[15px] hover:bg-ink/5";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1 hover:bg-ink/5 sm:pr-3"
        data-tour="menu"
      >
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-semibold text-on-ink">
          {initials(name)}
          {account?.missing.length ? (
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-amber-500 ring-2 ring-surface" aria-label="Profile not complete" />
          ) : null}
        </span>
        <span className="hidden max-w-[10rem] truncate text-sm font-medium sm:block">{name}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl bg-surface p-2 shadow-xl ring-1 ring-ink/10">
          <div className="px-3 pb-3 pt-2">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-sm text-ink/60">
              @{account?.username} · {account?.role === "helper" ? "Helper" : "Organiser"}
            </p>
          </div>
          <Link role="menuitem" href="/dashboard" className={item} onClick={() => setOpen(false)}>
            Your events
          </Link>
          <Link role="menuitem" href="/dashboard/settings" className={item} onClick={() => setOpen(false)}>
            Profile
            {account?.missing.length ? <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Finish</span> : null}
          </Link>
          <Link role="menuitem" href="/dashboard/settings?tab=security" className={item} onClick={() => setOpen(false)}>
            Password & security
          </Link>
          <Link role="menuitem" href="/dashboard/settings?tab=appearance" className={item} onClick={() => setOpen(false)}>
            Appearance
          </Link>
          <Link role="menuitem" href="/dashboard/help" className={item} onClick={() => setOpen(false)}>
            Help & guides
          </Link>
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              startTour(/^\/dashboard\/events\/\d+$/.test(window.location.pathname) ? "event" : "home");
            }}
          >
            Take the tour
          </button>
          <div className="mx-3 my-2 flex rounded-xl bg-ink/5 p-1" role="group" aria-label="Theme">
            {(["light", "dark", "system"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setThemeChoice(t);
                  setTheme(t);
                }}
                aria-pressed={theme === t}
                className={`flex-1 rounded-lg py-1.5 text-sm ${theme === t ? "bg-surface font-semibold shadow-sm" : "text-ink/70"}`}
              >
                {t === "system" ? "Device" : t === "light" ? "Light" : "Dark"}
              </button>
            ))}
          </div>
          <button role="menuitem" type="button" onClick={() => logout("/login")} className={`${item} text-red-700 dark:text-red-300`}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

/** "Confirm your email" until the link in the confirm email is used. Resend button included. */
function VerifyEmailReminder() {
  const account = useAccount();
  const path = usePathname();
  const [state, setState] = useState<"idle" | "sending" | "sent" | string>("idle");
  // One banner at a time: the profile reminder goes first.
  if (!account?.unverifiedEmail || (account.remind && !path.startsWith("/dashboard/settings"))) return null;
  async function resend() {
    setState("sending");
    const res = await fetch("/api/org/account/verify", { method: "POST" }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setState(res?.ok ? "sent" : data?.error || "Couldn't send. Check your internet.");
  }
  return (
    <div className="bg-sky-50 text-sky-950 dark:bg-sky-900/30 dark:text-sky-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm">
        <p className="mr-auto">
          {state === "sent" ? (
            <>
              Sent. Check <b>{account.unverifiedEmail}</b> (and the spam folder) and tap the button in the email.
            </>
          ) : (
            <>
              <b>Confirm your email:</b> tap the link we sent to <b>{account.unverifiedEmail}</b>.
            </>
          )}
        </p>
        {state !== "sent" && (
          <button
            type="button"
            onClick={resend}
            disabled={state === "sending"}
            className="rounded-lg bg-sky-900 px-3 py-1.5 font-semibold text-white disabled:opacity-60 dark:bg-sky-200 dark:text-sky-950"
          >
            {state === "sending" ? "Sending…" : "Resend email"}
          </button>
        )}
        {state !== "idle" && state !== "sending" && state !== "sent" && <p className="w-full text-red-700 dark:text-red-300">{state}</p>}
      </div>
    </div>
  );
}

/** "Finish your profile" until it's complete. "Not now" hides it until the next login. */
function ProfileReminder() {
  const account = useAccount();
  const router = useRouter();
  const path = usePathname();
  const [hidden, setHidden] = useState(false);
  if (!account?.remind || hidden || path.startsWith("/dashboard/settings")) return null;
  const list = account.missing;
  const what = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0];
  return (
    <div className="bg-amber-50 text-amber-950 dark:bg-amber-900/30 dark:text-amber-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm">
        <p className="mr-auto">
          <b>Finish your profile:</b> add your {what}. It helps us reach you and lets you reset your password by email.
        </p>
        <Link href="/dashboard/settings" className="rounded-lg bg-amber-900 px-3 py-1.5 font-semibold text-white dark:bg-amber-200 dark:text-amber-950">
          Complete profile
        </Link>
        <button
          type="button"
          className="rounded-lg px-2 py-1.5 font-medium hover:bg-amber-900/10"
          onClick={async () => {
            setHidden(true);
            await fetch("/api/org/account/prefs", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ profileLater: true }),
            }).catch(() => null);
            router.refresh();
          }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}

/**
 * Shown when this page is open on a different address from the one inside invite links and QR codes
 * (e.g. a Vercel preview address, or a SITE_URL typed wrong), so the organiser notices before sending invites.
 */
function WrongSiteUrlBanner() {
  const configured = useSiteUrl();
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => setHere(window.location.origin), []);
  if (!here || /\/\/(localhost|127\.0\.0\.1)/.test(here) || here === configured) return null;
  return (
    <p className="bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
      <b>Heads up: invite links and QR codes use {configured}</b>, but you are on <b>{here}</b>. That is fine if{" "}
      {configured} is your main address. If it isn&apos;t, set <code>SITE_URL</code> to <b>{here}</b> in Vercel and
      redeploy.
    </p>
  );
}

/** Warns the organiser when invite links would point at localhost (they won't open for guests). */
export function LocalUrlBanner({ siteUrl }: { siteUrl: string }) {
  return (
    <p className="rounded-lg bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
      <b>Invite links point to {siteUrl}</b>, which only works on this computer, so they won&apos;t open on
      guests&apos; phones. That&apos;s expected while testing locally. On Vercel the live address is picked up
      automatically.
    </p>
  );
}
