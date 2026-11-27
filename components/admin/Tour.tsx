"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { APP_NAME } from "@/lib/site";
import { useAccount } from "./AccountContext";

/**
 * The welcome tour: a spotlight that walks through the screen, one element at a time.
 *  - "home" (Your events): starts by itself until finished or skipped (saved on the account).
 *  - "event" (inside an event): starts by itself the first time an event is opened on this device.
 * Anyone can start it again: menu → "Take the tour", Settings → Help, or the Help page (startTour()).
 * Elements are found by their data-tour="…" attribute; steps whose element isn't on screen are skipped.
 */
type Step = { target?: string; title: string; body: string };
export type TourName = "home" | "event";

const TOURS: Record<TourName, Step[]> = {
  home: [
    { title: `Welcome to ${APP_NAME}!`, body: "A one-minute tour of where everything is. You can leave it any time and take it again from your menu." },
    { target: "menu", title: "Your menu", body: "Profile, password, appearance (light or dark), help, this tour, and log out all live here." },
    { target: "guide", title: "Getting started", body: "These steps tick themselves off as you go: profile, first event, card, guests, ushers and a rehearsal scan." },
    { target: "new-event", title: "Create an event", body: "Each event has its own guests, invite card, ushers, helpers and scanner." },
    { target: "events", title: "Your events", body: "Tap an event to manage it. Events you help with show who owns them." },
    { target: "help", title: "Help & guides", body: "Step-by-step guides for everything, from importing guests to the day itself." },
    { title: "You're all set", body: "Open an event and you'll get a short tour of its tabs too." },
  ],
  event: [
    { target: "event-tabs", title: "Everything for this event", body: "Guests, Invite card, Ushers, Team (helpers and activity), Details and the Scanner. Swipe the tabs on a phone." },
    { target: "add-guest", title: "Add guests", body: "One at a time, or import an Excel / CSV list. You see a preview before anything is saved." },
    { target: "rsvp", title: "RSVPs", body: "Guests can answer Coming / Not coming on their invite page. Tap a number to see who." },
    { target: "guest-actions", title: "Send invites", body: "WhatsApp opens with this guest's message and link ready. You can also copy the link, email it or download their card." },
    { target: "tab-card", title: "Design the card", body: "Colours, lettering, frame and wording. Every guest's card and invite page follow it." },
    { target: "tab-ushers", title: "Ushers", body: "Each usher gets a private scanner link and PIN for the gate. Turn one off and their phone stops at once." },
    { target: "tab-scanner", title: "The scanner", body: "Scan here yourself, or let ushers do it. First scan admits; a copied QR is refused." },
    { title: "That's the tour", body: "Tip: send yourself a test invite first and open it on your phone to see what guests see." },
  ],
};

/** Start a tour from anywhere (menu, settings, help page). */
export function startTour(name: TourName) {
  window.dispatchEvent(new CustomEvent("ospiti:tour", { detail: name }));
}

type Rect = { top: number; left: number; width: number; height: number };

/** The first element with data-tour="name" that is actually shown (phone and desktop layouts both exist). */
function visibleTarget(name: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

export function TourHost() {
  const account = useAccount();
  const path = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const [tour, setTour] = useState<TourName | null>(null);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [narrow, setNarrow] = useState(false);
  // The account info is loaded with the page; remember a finished tour until the next full load.
  const homeDone = useRef(false);

  const onEventPage = /^\/dashboard\/events\/\d+$/.test(path);
  const onHome = path === "/dashboard";

  // Steps whose element is on this screen (checked when the tour starts).
  const [steps, setSteps] = useState<Step[]>([]);
  const begin = useCallback((name: TourName) => {
    setSteps(TOURS[name].filter((s) => !s.target || visibleTarget(s.target)));
    setI(0);
    setTour(name);
  }, []);

  // Start by itself: home tour until done once; event tour the first time on this device.
  useEffect(() => {
    if (!account) return;
    const t = setTimeout(() => {
      if (onHome && (params.get("tour") === "1" || (account.tourDue && !homeDone.current))) begin("home");
      else if (onEventPage) {
        let seen = true;
        try {
          seen = localStorage.getItem("tour:event") === "done";
        } catch {}
        if (!seen && visibleTarget("add-guest")) begin("event");
      }
    }, 900); // let the page (and the guest list) load first
    return () => clearTimeout(t);
  }, [account, onHome, onEventPage, params, begin]);

  // Started from the menu / help: the event tour only makes sense on an event page, the home tour on /dashboard.
  useEffect(() => {
    const onStart = (e: Event) => {
      const name = (e as CustomEvent<TourName>).detail;
      if (name === "event" && !onEventPage) return;
      if (name === "home" && !onHome) return router.push("/dashboard?tour=1");
      begin(name);
    };
    window.addEventListener("ospiti:tour", onStart);
    return () => window.removeEventListener("ospiti:tour", onStart);
  }, [begin, onEventPage, onHome, router]);

  const step = tour ? steps[i] : null;

  // Follow the highlighted element (scroll it into view; track resizes and scrolling).
  useLayoutEffect(() => {
    if (!step) return;
    const measure = () => {
      setNarrow(window.innerWidth < 640);
      const el = step.target ? visibleTarget(step.target) : null;
      if (!el) return setRect(null);
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const el = step.target ? visibleTarget(step.target) : null;
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    measure();
    const t = setTimeout(measure, 400);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step]);

  const finish = useCallback(() => {
    if (tour === "home") {
      homeDone.current = true;
      void fetch("/api/org/account/prefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tourSeen: true }),
      }).catch(() => null);
      if (params.get("tour")) router.replace("/dashboard");
    } else if (tour === "event") {
      try {
        localStorage.setItem("tour:event", "done");
      } catch {}
    }
    setTour(null);
    setRect(null);
  }, [tour, params, router]);

  useEffect(() => {
    if (!tour) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setI((x) => Math.min(x + 1, steps.length - 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tour, steps.length, finish]);

  const cardStyle = useMemo<React.CSSProperties>(() => {
    if (!rect) {
      return narrow
        ? { left: 16, right: 16, top: "50%", transform: "translateY(-50%)" }
        : { left: "50%", top: "50%", transform: "translate(-50%, -50%)" };
    }
    const below = rect.top + rect.height + 16;
    const roomBelow = typeof window !== "undefined" ? window.innerHeight - below : 400;
    if (narrow) return roomBelow > 230 ? { left: 16, right: 16, top: below } : { left: 16, right: 16, top: Math.max(16, rect.top - 236) };
    const left = Math.min(Math.max(16, rect.left), (typeof window !== "undefined" ? window.innerWidth : 1200) - 376);
    return roomBelow > 220 ? { left, top: below } : { left, top: Math.max(16, rect.top - 220) };
  }, [rect, narrow]);

  if (!tour || !step) return null;
  const last = i === steps.length - 1;
  const pad = 8;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {/* The dim layer with a window over the highlighted element */}
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-xl transition-all duration-300 ease-out"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: "0 0 0 4px rgba(210,174,114,0.9), 0 0 0 9999px rgba(10,8,7,0.62)",
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-[rgba(10,8,7,0.62)]" />
      )}
      <div className="fixed inset-0" onClick={finish} aria-hidden />
      <div
        className="fixed w-auto rounded-2xl bg-surface p-5 text-ink shadow-2xl ring-1 ring-ink/10 sm:w-[360px]"
        style={cardStyle}
      >
        <p className="text-xs font-medium text-ink/55">
          {i + 1} of {steps.length}
        </p>
        <h2 id="tour-title" className="mt-1 font-serif text-xl">
          {step.title}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{step.body}</p>
        <div className="mt-3 flex gap-1" aria-hidden>
          {steps.map((s, n) => (
            <span key={s.title} className={`h-1.5 flex-1 rounded-full ${n <= i ? "bg-gold" : "bg-ink/10"}`} />
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={finish} className="mr-auto rounded-lg px-2 py-2 text-sm text-ink/60 hover:bg-ink/5">
            {last ? "Close" : "Skip tour"}
          </button>
          {i > 0 && (
            <button type="button" onClick={() => setI(i - 1)} className="rounded-lg px-3 py-2 text-sm font-medium ring-1 ring-ink/15 hover:bg-ink/5">
              Back
            </button>
          )}
          <button
            type="button"
            autoFocus
            onClick={() => (last ? finish() : setI(i + 1))}
            className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-on-ink hover:opacity-90"
          >
            {last ? "Done" : i === 0 ? "Show me" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
