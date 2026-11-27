import { AdminHeader } from "@/components/admin/AdminHeader";
import { CardDesigner } from "@/components/admin/CardDesigner";
import { HowTo } from "@/components/admin/HowTo";
import { pageEvent } from "@/lib/auth";
import { readDesign } from "@/lib/cardDesign";
import { eventTitle, eventType } from "@/lib/eventTypes";
import { formatEventDate, formatEventTime } from "@/lib/format";

export const metadata = { title: "Invite card", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { session, event } = await pageEvent((await params).id);
  const date = formatEventDate(event.event_date);
  const time = formatEventTime(event.event_date);
  return (
    <div className="min-h-dvh bg-ivory">
      <AdminHeader event={event} viewer={session.role === "super" ? "super" : "organiser"} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div>
          <h1 className="font-serif text-3xl">Invite card</h1>
          <p className="mt-1 text-sm text-ink/60">
            How every guest&apos;s card, invite page and WhatsApp preview look for <b>{event.name}</b>.
          </p>
        </div>
        <HowTo id="card" />
        <CardDesigner
          initial={readDesign(event.card_design)}
          event={{
            id: event.id,
            title: eventTitle(event),
            kicker: eventType(event.type).kicker,
            when: date ? `${date}${time ? ` · ${time}` : ""}` : null,
            venue: event.venue,
            photoUrl: event.photo_version ? `/api/photo/${event.public_id}?v=${event.photo_version}` : null,
          }}
        />
      </main>
    </div>
  );
}
