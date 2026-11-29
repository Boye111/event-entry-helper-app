import type { Metadata } from "next";
import Link from "next/link";
import { EventPhoto } from "@/components/EventPhoto";
import { cardFaces } from "@/components/InviteCardFace";
import { RsvpForm } from "@/components/RsvpForm";
import { Ornament } from "@/components/Ornament";
import { ThemeToggle } from "@/components/ThemeToggle";
import { paletteOf, readDesign, withAlpha } from "@/lib/cardDesign";
import { eventTitle, eventType } from "@/lib/eventTypes";
import { formatEventDate, formatEventTime, plural } from "@/lib/format";
import { loadInvite } from "@/lib/invite";
import { qrDataUrl } from "@/lib/qr";
import { inviteUrl } from "@/lib/siteUrl";

// READ-ONLY. This page must never check a guest in — only the usher scanner does that.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const data = await loadInvite(code);
  if (!data) return { title: "Invite not found", robots: { index: false } };
  const { guest, event } = data;
  const title = `${guest.name}, you're invited: ${eventTitle(event)}`;
  const description =
    [formatEventDate(event.event_date), event.venue].filter(Boolean).join(" · ") ||
    "Tap to view your invitation and entry QR code.";
  // Small landscape preview made for WhatsApp (absolute URL via metadataBase = siteUrl()).
  const image = { url: `/api/og/${code}`, width: 1200, height: 630, type: "image/jpeg", alt: eventTitle(event) };
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", url: inviteUrl(code), images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function InvitePage({ params }: Props) {
  const { code } = await params;
  const data = await loadInvite(code);

  if (!data) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-ivory px-6 text-center">
        <div className="max-w-sm">
          <h1 className="font-serif text-3xl">Invite not found</h1>
          <p className="mt-4 text-ink/70">
            We couldn&apos;t find this invitation. Please check the link you were sent, or contact the host.
          </p>
        </div>
      </main>
    );
  }

  const { guest, event: e } = data;
  const qr = await qrDataUrl(code, 720);
  const date = formatEventDate(e.event_date);
  const time = formatEventTime(e.event_date);
  const title = eventTitle(e);
  // A custom card design also styles this page (its colours and lettering, in light or dark as designed).
  // The classic design keeps following the guest's own light / dark setting.
  const d = readDesign(e.card_design);
  const custom = JSON.stringify(e.card_design ?? {}) !== "{}";
  const p = paletteOf(d);
  const faces = cardFaces(d.font);
  const pageStyle = custom
    ? ({
        background: `linear-gradient(180deg, ${p.bg[0]}, ${p.bg[1]})`,
        color: p.ink,
        colorScheme: p.dark ? "dark" : "light",
        // Re-point the theme colours used below at the design's palette.
        "--ink": p.ink,
        "--sage": p.muted,
        "--gold": p.accent,
        "--surface": p.dark ? withAlpha("#ffffff", 0.06) : "#ffffff",
        "--on-ink": p.dark ? "#131110" : "#ffffff",
      } as React.CSSProperties)
    : undefined;
  const titleStyle = custom ? { fontFamily: faces.title, fontSize: d.font === "script" ? "1.25em" : undefined } : undefined;
  const bodyFont = custom ? { fontFamily: faces.body } : undefined;

  return (
    <main
      className={`relative min-h-dvh px-5 py-10 sm:py-14 lg:flex lg:items-center ${custom ? "" : "bg-gradient-to-b from-ivory to-blush/60"}`}
      style={pageStyle}
    >
      {!custom && <ThemeToggle className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))]" />}
      <div className="mx-auto w-full max-w-md text-center lg:grid lg:max-w-5xl lg:grid-cols-2 lg:items-center lg:gap-14">
        <div>
          <EventPhoto publicId={e.public_id} version={e.photo_version} alt={title} className="mb-8 max-h-[26rem] lg:max-h-[30rem]" />
          <p className="text-[11px] uppercase tracking-[0.3em] text-sage" style={bodyFont}>
            {d.kicker || eventType(e.type).kicker}
          </p>
          <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl" style={titleStyle}>
            {title}
          </h1>
          <Ornament className="my-6" />

          <p className="font-serif text-2xl italic" style={bodyFont}>
            {d.greeting ? `${d.greeting} ${guest.name}, you're invited` : `You're invited, ${guest.name}`}
          </p>
          {d.message && (
            <p className="mt-3 italic opacity-80" style={bodyFont}>
              {d.message}
            </p>
          )}

          <div className="mt-6 space-y-1 text-ink/80">
            {date && <p className="font-medium text-ink">{date}</p>}
            {time && <p>{time}</p>}
            {e.venue && <p>{e.venue}</p>}
            {e.dress_code && (
              <p className="pt-2 text-sm">
                <span className="text-[11px] uppercase tracking-widest text-sage">Dress code · </span>
                {e.dress_code}
              </p>
            )}
          </div>
          {e.note && <p className="mt-8 hidden text-sm italic text-ink/70 lg:block">{e.note}</p>}
        </div>

        <div>
          <div className="mt-8 rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-gold/20 lg:mt-0">
            {guest.seats_in >= guest.seats ? (
              <div className="py-10">
                <p className="text-5xl">✓</p>
                <p className="mt-3 font-serif text-2xl">Checked in</p>
                <p className="mt-2 text-sm text-ink/60">Welcome! Enjoy the celebration.</p>
              </div>
            ) : (
              <>
                {/* QR keeps its own white background so it scans in dark mode too */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt="Your entry QR code" className="mx-auto aspect-square w-full max-w-[340px] rounded-xl bg-white" />
                <p className="mt-3 font-medium">Show this QR at the gate</p>
                <p className="mt-1 text-sm text-ink/60">
                  {guest.seats_in > 0
                    ? `${guest.seats_in} of ${guest.seats} already in · admits ${plural(guest.seats - guest.seats_in, "more person", "more people")}`
                    : `Admits ${plural(guest.seats, "person", "people")}`}
                  {guest.table_no ? ` · Table ${guest.table_no}` : ""}
                </p>
                {guest.seats > 1 && guest.seats_in === 0 && (
                  <p className="mt-2 text-xs text-ink/50">Coming at different times? The same QR lets the rest in later.</p>
                )}
              </>
            )}
          </div>

          {!guest.checked_in_at && e.rsvp_enabled && (
            <div className="mt-6">
              <RsvpForm
                code={code}
                seats={guest.seats}
                initial={{ status: guest.rsvp_status, count: guest.rsvp_count, note: guest.rsvp_note }}
              />
            </div>
          )}
          {guest.seats_in < guest.seats && (
            <p className="mt-4 px-4 text-xs text-ink/50">
              Tip: take a screenshot of this page so you have your code even without internet.{" "}
              {guest.seats > 1 ? `It lets in ${guest.seats} people in total.` : "This code works once."} Please don&apos;t share it.
            </p>
          )}
          {e.note && <p className="mt-8 text-sm italic text-ink/70 lg:hidden">{e.note}</p>}
        </div>
      </div>
      <p className="mt-10 text-center text-xs opacity-60 lg:absolute lg:inset-x-0 lg:bottom-4 lg:mt-0">
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy
        </Link>
      </p>
    </main>
  );
}
