import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader, LocalUrlBanner } from "@/components/admin/AdminHeader";
import { DeleteEvent } from "@/components/admin/DeleteEvent";
import { GettingStarted, type Step } from "@/components/admin/GettingStarted";
import { card, pillMuted, primaryBtn } from "@/components/admin/styles";
import { getActiveSession, pageOrganiser } from "@/lib/auth";
import { eventType } from "@/lib/eventTypes";
import { limitsFor } from "@/lib/config";
import { listEvents } from "@/lib/events";
import { onboardingProgress } from "@/lib/onboarding";
import { displayName, getOrganiser, missingProfile } from "@/lib/organisers";
import { formatEventDate, plural } from "@/lib/format";
import { siteUrl, siteUrlIsLocal } from "@/lib/siteUrl";

export const metadata = { title: "Your events", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Events this account owns, plus events it helps with. */
export default async function EventsPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  if ((await getActiveSession())?.role === "super") redirect("/admin");
  const session = await pageOrganiser();
  const id = session.organiserId!;
  const [events, org, progress, limits] = await Promise.all([listEvents(id), getOrganiser(id), onboardingProgress(id), limitsFor(id)]);
  if (!org) redirect("/login");
  const canCreate = session.accountRole === "organiser";
  const welcome = (await searchParams).welcome === "1";
  const atLimit = canCreate && limits.events >= limits.maxEvents;

  const ev = progress.firstEventId ? `/dashboard/events/${progress.firstEventId}` : null;
  const steps: Step[] = [
    { title: "Finish your profile", text: "Add your full name, email and phone so we can reach you and you can reset your password.", done: missingProfile(org).length === 0, href: "/dashboard/settings", action: "Open profile" },
    ...(canCreate
      ? [{ title: "Create your first event", text: "Pick the kind of event, add the date, venue and a photo or flyer.", done: progress.events > 0, href: "/dashboard/events/new", action: "Create event" }]
      : [{ title: "Open the event you're helping with", text: "It appears below once the organiser has added you.", done: progress.events > 0, href: null, action: "" }]),
    { title: "Design the invite card", text: "Choose colours, lettering and your own words.", done: progress.designedCard, href: ev && `${ev}/card`, action: "Design card" },
    { title: "Add your guests", text: "One by one or from an Excel / CSV list. Then send yourself a test invite on WhatsApp.", done: progress.guests > 0, href: ev, action: "Add guests" },
    { title: "Add your ushers", text: "Each gets a private scanner link and PIN for the gate.", done: progress.ushers > 0, href: ev && `${ev}/ushers`, action: "Add ushers" },
    { title: "Do a rehearsal scan", text: "Scan a test guest's QR with the scanner, then undo the check-in on the guest list.", done: progress.checkins > 0, href: progress.firstEventId ? `/scan?event=${progress.firstEventId}` : null, action: "Open scanner" },
  ];
  const showGuide = welcome || !org.guide_hidden_at;

  return (
    <div className="min-h-dvh bg-ivory">
      <AdminHeader />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {siteUrlIsLocal() && <LocalUrlBanner siteUrl={siteUrl()} />}
        {showGuide && (
          <div data-tour="guide">
            <GettingStarted steps={steps} welcome={welcome} name={displayName(org).split(" ")[0]} />
          </div>
        )}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-serif text-3xl">Your events</h1>
            <p className="mt-1 text-sm text-ink/60">
              {canCreate
                ? "Each event has its own guests, ushers, team and scanner."
                : "Events you've been invited to help with."}
            </p>
          </div>
          {canCreate && (
            <div className="flex flex-col items-end gap-1">
              {atLimit ? (
                <span className={`${primaryBtn} cursor-not-allowed opacity-50`} title="You've reached your event limit">
                  + New event
                </span>
              ) : (
                <Link href="/dashboard/events/new" className={primaryBtn} data-tour="new-event">
                  + New event
                </Link>
              )}
              <span className="text-xs text-ink/55">
                {limits.events} of {limits.maxEvents} events used{atLimit ? ": delete one or ask the app owner for more" : ""}
              </span>
            </div>
          )}
        </div>

        {events.length === 0 ? (
          <div className={`${card} p-10 text-center`} data-tour="events">
            <p className="font-serif text-2xl">No events yet</p>
            {canCreate ? (
              <>
                <p className="mt-2 text-ink/60">Create your first event, then add guests and ushers to it.</p>
                <Link href="/dashboard/events/new" className={`${primaryBtn} mt-6`}>
                  Create an event
                </Link>
              </>
            ) : (
              <p className="mt-2 text-ink/60">When an organiser adds you to their event, it shows up here.</p>
            )}
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-tour="events">
            {events.map((e) => {
              const pct = e.seats ? Math.round((e.arrived_seats / e.seats) * 100) : 0;
              return (
                <li key={e.id} className={`${card} flex flex-col transition hover:ring-ink/25 hover:shadow-sm`}>
                  <Link href={`/dashboard/events/${e.id}`} className="block flex-1 p-5 pb-3">
                    <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-sage">
                      {eventType(e.type).label}
                      {e.access === "helper" && <span className={`${pillMuted} normal-case tracking-normal`}>Helping {e.owner}</span>}
                    </p>
                    <p className="mt-1 font-serif text-xl leading-snug">{e.name}</p>
                    <p className="mt-1 text-sm text-ink/60">
                      {[formatEventDate(e.event_date) ?? "No date yet", e.venue].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-4 text-sm tabular-nums">
                      <b>{plural(e.guests, "invite")}</b> · {e.seats} people · {e.arrived_guests} arrived
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10">
                      <div className="h-full bg-sage" style={{ width: `${pct}%` }} />
                    </div>
                  </Link>
                  {e.access === "owner" && (
                    <div className="border-t border-ink/5 px-3 py-2">
                      <DeleteEvent eventId={e.id} eventName={e.name} compact />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
