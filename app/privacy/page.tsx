import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { contactEmail } from "@/lib/email";
import { APP_NAME } from "@/lib/site";

export const metadata = {
  title: "Privacy policy",
  description: `How ${APP_NAME} collects, uses and protects personal data.`,
};

const UPDATED = "27 November 2026";

/**
 * Plain-language privacy policy, written with the Nigeria Data Protection Act 2023 (NDPA) in mind.
 * Organisers decide which guests to invite (they control guest data); Ospiti processes it for them.
 */
export default function PrivacyPage() {
  const email = contactEmail();
  const contact = email ? (
    <a href={`mailto:${email}`} className="font-medium underline underline-offset-4">
      {email}
    </a>
  ) : (
    "the email address that sends our account emails"
  );
  const h2 = "mt-12 font-serif text-2xl";
  const p = "mt-3 text-[17px] leading-relaxed";
  const ul = "mt-3 list-disc space-y-2 pl-6 text-[17px] leading-relaxed";

  return (
    <div className="min-h-dvh bg-ivory">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Link href="/">
          <Logo />
        </Link>
        <ThemeToggle />
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-6">
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">Privacy policy</h1>
        <p className="mt-3 text-ink/70">Last updated {UPDATED}</p>

        <p className={`${p} mt-8`}>
          {APP_NAME} helps people run weddings and other events: they invite guests with personal QR codes, and ushers
          check guests in at the gate. This page explains what personal data that involves, why, who can see it, how long
          it is kept, and your rights under the Nigeria Data Protection Act 2023.
        </p>

        <h2 className={h2}>Who is responsible</h2>
        <p className={p}>
          <b>For organiser accounts</b> (people who sign up to run events), {APP_NAME} is responsible for the data.
        </p>
        <p className={p}>
          <b>For guests, ushers and helpers</b>, the organiser of the event decides who is invited and what is entered
          about them. The organiser is responsible for that data and for having a good reason to use it (for example,
          you invited the guest and they gave you their number). {APP_NAME} stores and processes it on the organiser&apos;s
          behalf, only to run their event.
        </p>
        <p className={p}>Questions or requests: {contact}.</p>

        <h2 className={h2}>What we collect</h2>
        <ul className={ul}>
          <li>
            <b>Organisers and helpers:</b> full name, username, email, phone number, an optional business name, and a
            password (stored only as a one-way scrambled hash, never readable). Also when you last logged in.
          </li>
          <li>
            <b>Guests</b> (entered by the organiser): name, phone number, email, number of seats, side or group, table,
            the time they were checked in and by which usher, and their RSVP answer and message if they give one.
          </li>
          <li>
            <b>Ushers</b> (entered by the organiser): name, phone number, and when they logged in to the scanner.
          </li>
          <li>
            <b>Event details</b>: name, date, venue, dress code, a note, and the photo or flyer the organiser uploads.
          </li>
          <li>
            <b>Activity records</b>: which account did important things (for example deleted guests or undid a
            check-in), so organisers can see who changed what.
          </li>
          <li>
            <b>Technical data</b>: your IP address is used briefly to slow down repeated login attempts and is not stored
            with your account. Our hosting provider keeps standard server logs.
          </li>
        </ul>

        <h2 className={h2}>Why we use it</h2>
        <ul className={ul}>
          <li>To provide the service: show invitations, check guests in once at the gate, and give organisers their guest lists and headcounts (performance of a contract).</li>
          <li>To keep accounts secure: logins, password resets, confirming email addresses, limiting attempts (legitimate interest).</li>
          <li>To send emails you asked for, such as a password reset or an email confirmation link. We don&apos;t send marketing.</li>
          <li>To follow the law, if we are lawfully required to.</li>
        </ul>
        <p className={p}>We do not sell personal data and do not use it for advertising.</p>

        <h2 className={h2}>Cookies and storage on your device</h2>
        <p className={p}>
          We use one cookie to keep you logged in. Your light or dark mode choice and a few &ldquo;don&apos;t show this
          again&rdquo; choices are saved in your browser&apos;s local storage. No advertising or tracking cookies.
        </p>

        <h2 className={h2}>Who can see it</h2>
        <ul className={ul}>
          <li>Guests see only their own invitation.</li>
          <li>An event&apos;s owner and the helpers they add see that event&apos;s guests, ushers and activity. Ushers see guest names and check-in details for their event only.</li>
          <li>The app owner can see all accounts and events, to run and support the service.</li>
          <li>
            Service providers that host or deliver the service for us: Vercel (website hosting), Supabase (database), and
            Google Gmail or Resend (sending account emails). Their servers may be outside Nigeria; we rely on their
            security commitments and standard contractual protections for these transfers.
          </li>
          <li>When an organiser taps WhatsApp or Email to send an invitation, the message is sent from their own phone or email account, under WhatsApp&apos;s or their email provider&apos;s terms.</li>
        </ul>

        <h2 className={h2}>How long we keep it</h2>
        <ul className={ul}>
          <li>Guest, usher and event data stay until the organiser deletes the guests or the event. We encourage organisers to delete an event once they no longer need it; download a copy first if you want one.</li>
          <li>Organiser accounts stay until they are deleted. Deleting an account also deletes the events it owns.</li>
          <li>Password-reset and email-confirmation links expire within 48 hours.</li>
        </ul>

        <h2 className={h2}>How we protect it</h2>
        <p className={p}>
          Connections are encrypted (https). Passwords are hashed. Invitation codes and links are long and random so they
          can&apos;t be guessed. Each organiser can only reach their own events. Ushers&apos; access can be switched off at
          any time. No system is perfectly secure; if a breach affecting you happens, we will tell the affected organisers
          and the Nigeria Data Protection Commission as the law requires.
        </p>

        <h2 className={h2}>Your rights</h2>
        <p className={p}>Under the NDPA you can ask to:</p>
        <ul className={ul}>
          <li>see the personal data held about you, and get a copy;</li>
          <li>correct it if it is wrong;</li>
          <li>have it deleted, or its use limited;</li>
          <li>object to how it is used, and withdraw consent where we rely on it.</li>
        </ul>
        <p className={p}>
          <b>Organisers</b> can see and change their profile under Settings, and ask us to delete their account at {contact}.
          <b> Guests and ushers</b> should first contact the organiser who invited them (they can edit or delete your
          details); you can also write to us and we will pass the request on or help. We answer within 30 days. If you
          are not satisfied, you can complain to the Nigeria Data Protection Commission (ndpc.gov.ng).
        </p>

        <h2 className={h2}>Children</h2>
        <p className={p}>
          Organiser accounts are for adults (18+). Organisers who invite children should enter only what the event needs.
        </p>

        <h2 className={h2}>Changes</h2>
        <p className={p}>
          If we change this policy we will update the date at the top. Important changes will be shown in the app.
        </p>

        <p className="mt-14">
          <Link href="/" className="font-medium underline underline-offset-4">
            Back to {APP_NAME}
          </Link>
        </p>
      </main>
    </div>
  );
}
