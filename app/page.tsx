import Image from "next/image";
import Link from "next/link";
import { InviteCardFace } from "@/components/InviteCardFace";
import { DragRow } from "@/components/landing/DragRow";
import { EventIndex } from "@/components/landing/EventIndex";
import { LiveCard } from "@/components/landing/LiveCard";
import { SiteNav } from "@/components/landing/SiteNav";
import { LogoMark } from "@/components/Logo";
import { RevealObserver } from "@/components/Reveal";
import { DEFAULT_DESIGN } from "@/lib/cardDesign";
import { APP_NAME } from "@/lib/site";
import { PHOTO_CREDITS } from "@/lib/landingPhotos";

export const metadata = {
  title: { absolute: `${APP_NAME}: QR invitations & one-scan gate entry for weddings and events` },
  description:
    "Send every guest a personal invitation card with their own QR code on WhatsApp. Ushers scan it at the gate, and each code lets in one guest, once.",
  openGraph: { images: [{ url: "/landing/couple-hero.jpg", width: 1400, height: 1750 }] },
};

const pad = "px-5 sm:px-8";
const wrap = "mx-auto max-w-[90rem]";
const btn =
  "inline-flex items-center justify-center rounded-full px-7 py-4 text-[17px] font-semibold transition active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4";

// What Ospiti actually produces: the WhatsApp message a guest receives and the slips at the gate.
const SLIPS: { title: string; lines: string[]; h: string; tilt?: string }[] = [
  {
    title: "To: Chief Okafor",
    lines: ["Hello Chief Okafor!", "You're invited to Tunde & Bisi's Wedding. This invite admits 2 people.", "Your personal invite & entry QR code:", "ospiti.app/invite/K7…"],
    h: "h-[38svh]",
    tilt: "-rotate-1",
  },
  { title: "Gate 1 · 2:14 PM", lines: ["ADMIT", "Adaeze Bello", "Give 2 wristbands", "Bride · Table 4", "Usher: Kemi"], h: "h-[30svh]" },
  {
    title: "To: Aunty Ngozi",
    lines: ["Hello Aunty Ngozi!", "You're invited to Tunde & Bisi's Wedding.", "Please show the QR code at the gate. It can only be used once."],
    h: "h-[44svh]",
    tilt: "rotate-[1.5deg]",
  },
  { title: "Gate 2 · 2:31 PM", lines: ["ALREADY USED", "Adaeze Bello", "Checked in at 2:14 PM", "by Kemi", "Do not admit."], h: "h-[34svh]" },
  { title: "Headcount · 3:05 PM", lines: ["Arrived: 212 invites", "People inside: 341", "Still to come: 138", "Ushers on duty: 4"], h: "h-[27svh]", tilt: "-rotate-[1.5deg]" },
  {
    title: "To: Usher Kemi",
    lines: ["Thank you for being an usher at Tunde & Bisi's Wedding.", "Open your scanner link on the day.", "Your PIN: 4 8 2 1"],
    h: "h-[40svh]",
  },
];

const GUESTS = [
  ["Adaeze Bello", true], ["Chief Okafor", true], ["Aunty Ngozi", false], ["Femi Adeyemi", true], ["Halima Musa", true],
  ["Uncle Segun", false], ["Chiamaka Eze", true], ["Dr. Babatunde Cole", true], ["Mrs. Ibekwe", false], ["Kelechi & Amara", true],
  ["Yusuf Bello", true], ["Mama Tola", true], ["Pastor & Mrs. Ade", false], ["Ruth Oyelaran", true], ["Emeka Nwosu", true],
  ["Grace Akande", false], ["Tobi Lawal", true], ["Zainab Sule", true],
] as const;

const FAQ: [string, string][] = [
  ["Do guests need to install anything?", "No. Each guest gets a link on WhatsApp or by email. It opens their invitation and QR code in any phone browser. Ushers don't install anything either: they open their own scanner link."],
  ["What stops a guest forwarding the QR to a friend?", "Each code works once. The first scan admits; every later scan of the same code shows a red ALREADY USED screen with the time and the usher who let them in."],
  ["What if several ushers scan the same code at the same moment?", "Only one of them gets ADMIT. The check happens in a single step in the database, so two gates can never both let the same code in."],
  ["Can I add guests from Excel?", "Yes. Upload an Excel, CSV or PDF list with names, phone numbers, emails, seats, side and table. You see a preview before anything is saved."],
  ["What if a guest forgot their phone or has no data?", "Ushers can search the list by name or phone number and check the guest in by hand. It still counts once."],
  ["Can my planner or family help?", "Yes. Invite helpers to an event. They can manage guests, ushers and the scanner, but only you can delete the event or change who helps."],
  ["Can one invite admit more than one person?", "Yes. Set the number of seats on each invite. If they arrive at different times, the usher lets in whoever is at the gate and the same QR admits the rest later, never more than the seats on the invite."],
  ["Can I change how the card looks?", "Yes. Pick colours, lettering, a frame, the greeting and a short line of your own, and add a couple photo or your flyer. Every guest's card follows your design."],
  ["How do I know who has arrived?", "Your guest list shows who is in, when, and which usher admitted them, with a live count of people inside. You can download it as a spreadsheet afterwards."],
  ["Does it cost anything?", "Creating an account is free. Each account can run a set number of events and guests; if you need more, ask the app owner to raise your limit."],
  ["Is my guest list private?", "Only you, the helpers you invite and the app owner can see your events. Guests only ever see their own invitation."],
  ["What do I need on the day?", "Two or three phones with a camera and mobile data or a MiFi for the ushers. Do a short rehearsal the day before with a few test guests."],
];

export default function Home() {
  return (
    <div className="bg-ivory text-ink">
      <SiteNav />
      <RevealObserver />

      <main>
        {/* ---------------------------------------------------------------- hero: the invitation itself */}
        <section className="relative grid min-h-[100svh] lg:grid-cols-2" aria-labelledby="hero-title">
          <div className="relative h-[62svh] overflow-hidden lg:h-auto">
            <Image
              src="/landing/couple-hero.jpg"
              alt="A smiling bride and groom standing together under a white garden gazebo on their wedding day"
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="slow-drift object-cover object-[50%_38%]"
            />
          </div>
          <div className="relative flex items-center justify-center bg-blush px-5 pb-16 sm:px-8 lg:py-24">
            <div
              className="relative -mt-28 w-full max-w-[560px] bg-surface px-7 py-12 text-center sm:px-12 lg:mt-0 lg:-translate-x-[16%] lg:aspect-[5/7] lg:max-h-[82svh] lg:min-h-[640px] lg:py-14 flex flex-col items-center justify-center"
              data-reveal
            >
              <LogoMark className="h-11 w-11 text-ink" />
              <h1 id="hero-title" className="mt-6 font-serif text-[2.7rem] leading-[1.02] tracking-tight sm:text-6xl">
                Invite them.
                <br />
                Scan them in.
              </h1>
              <p className="mt-7 max-w-[40ch] text-[17px] leading-relaxed">
                {APP_NAME} sends every guest a personal invitation card with their own QR code on WhatsApp. At the gate
                your ushers scan it, and each code lets in one guest, once.
              </p>
              <div className="mt-9 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
                <Link href="/signup" className={`${btn} w-full bg-ink text-on-ink hover:opacity-90 sm:w-auto`}>
                  Create your free account
                </Link>
                <Link href="/login" className={`${btn} w-full hover:bg-ink/5 sm:w-auto`}>
                  Log in
                </Link>
              </div>
              <p className="mt-9 text-[15px] leading-relaxed text-ink/70">
                Weddings · introductions · birthdays · burials · conferences · owambe
              </p>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- what it produces: slips along the edge */}
        <section className="relative h-[100svh] overflow-hidden bg-ink lg:h-[96svh]" aria-labelledby="slips-title">
          <Image src="/landing/celebration.jpg" alt="Wedding guests in bright traditional attire dancing and cheering outdoors" fill sizes="100vw" className="object-cover object-[50%_30%]" />
          <div className={`${wrap} ${pad} relative pt-24 lg:pt-28`}>
            <div className="max-w-[34rem] bg-[#131110]/70 p-6 text-[#faf7f2] sm:p-8 lg:ml-[14%]" data-reveal>
              <h2 id="slips-title" className="font-serif text-[2rem] leading-snug">
                Their invite arrives on WhatsApp.
              </h2>
              <p className="mt-4 text-[1.375rem] leading-snug">
                Tap Send and WhatsApp opens with the guest&apos;s own message and link, with a preview of your card. At the
                gate, every scan leaves a slip: who came in, when, and with which usher.
              </p>
            </div>
          </div>
          <div className="no-scrollbar absolute inset-x-0 bottom-0 flex items-end gap-3 overflow-x-auto px-5 sm:px-8 lg:overflow-visible">
            {SLIPS.map((s, i) => (
              <div
                key={s.title}
                data-ui
                data-reveal
                style={{ "--d": i } as React.CSSProperties}
                className={`${s.h} ${s.tilt ?? ""} w-[44vw] shrink-0 origin-bottom bg-[#faf7f2] p-4 text-[#2b2622] sm:w-[30vw] lg:w-auto lg:flex-1`}
              >
                <p className="text-[15px] font-bold">{s.title}</p>
                <p aria-hidden className="text-[15px] tracking-[0.3em] text-[#2b2622]/50">
                  ------------
                </p>
                {s.lines.map((l) => (
                  <p
                    key={l}
                    className={`mt-1.5 text-[15px] leading-snug ${
                      l === "ADMIT" ? "font-bold text-green-700" : l === "ALREADY USED" ? "font-bold text-red-700" : ""
                    }`}
                  >
                    {l}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* ---------------------------------------------------------------- live card */}
        <section id="design" className={`${wrap} ${pad} scroll-mt-20 py-24 lg:py-28`}>
          <LiveCard />
        </section>

        {/* ---------------------------------------------------------------- the printed guest list */}
        <section className="relative h-[92svh] min-h-[640px] overflow-hidden bg-[#4a5d49] text-[#faf7f2]" aria-labelledby="list-title">
          <div className={`${wrap} ${pad} grid h-full gap-10 pt-24 lg:grid-cols-12 lg:pt-32`}>
            <div className="lg:col-span-4" data-reveal>
              <h2 id="list-title" className="font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">
                Know who is in
              </h2>
              <p className="mt-6 max-w-[36ch] text-[17px] leading-relaxed">
                The list fills itself in as ushers scan. You see who arrived, when, which usher admitted them and how many
                people are inside, from your own phone, while you greet your guests.
              </p>
              <p className="mt-4 text-[15px]">
                On the sample list, <Check className="text-current" /> means arrived and grey means not yet.
              </p>
            </div>
            <div className="relative lg:col-span-7 lg:col-start-6">
              <div
                className="mx-auto w-full max-w-[640px] rotate-[1.5deg] bg-surface px-7 pb-24 pt-10 text-center text-ink sm:px-14"
                data-reveal
                style={{ "--d": 2 } as React.CSSProperties}
              >
                <p className="font-serif text-[2rem] leading-tight">Tunde & Bisi · guest list</p>
                <div className="relative mt-6 aspect-video w-full">
                  <Image src="/landing/couple-dance.jpg" alt="A bride and groom dancing under warm stage lights" fill sizes="560px" className="object-cover object-[50%_45%]" />
                </div>
                <p className="mt-7 text-[17px] leading-[1.75]">
                  {GUESTS.map(([n, arrived], i) => (
                    <span key={n}>
                      <span className={arrived ? "" : "text-ink/45"}>
                        {n}
                        {arrived && <Check className="text-[#4a5d49]" />}
                      </span>
                      {i < GUESTS.length - 1 && <span className="text-ink/40">&nbsp;·&nbsp;</span>}
                    </span>
                  ))}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- how it works: drag row of moments */}
        <section id="how" className="scroll-mt-20 py-24 lg:py-28" aria-labelledby="how-title">
          <DragRow
            heading={
              <div data-reveal>
                <h2 id="how-title" className="font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">
                  From guest list to gate
                </h2>
                <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed">
                  Eight moments, from the first guest you add to the last one through the gate.
                </p>
              </div>
            }
          >
            <Moment title="First, the event" text="Name it, pick the kind of event, add the date, venue, dress code and your photo or flyer." gap="h-20">
              <FakeForm />
            </Moment>
            <Moment title="Then your guests" text="Type them in or upload your Excel list. Set seats, side and table for each invite." gap="h-32">
              <FakeList />
            </Moment>
            <Moment title="Your card, your colours" text="Choose colours and lettering. Every guest's card follows your design with their own name." gap="h-24">
              <div className="flex h-full items-center justify-center bg-blush p-6">
                <InviteCardFace design={{ ...DEFAULT_DESIGN, theme: "sage" }} kicker="The wedding of" title="Tunde & Bisi" guestName="Halima" when="Saturday 12 December 2026" className="w-[78%]" />
              </div>
            </Moment>
            <Moment title="Sent on WhatsApp" text="One tap opens WhatsApp with the guest's message and link ready. Or send it by email." gap="h-36">
              <FakeChat />
            </Moment>
            <Moment title="Ushers get a link" text="Each usher gets a private scanner link and a PIN. Turn one off and their phone stops at once." gap="h-20">
              <FakeUsher />
            </Moment>
            <Moment title="The first scan admits" text="Green means let them in, and how many wristbands to give." gap="h-28">
              <FakeResult kind="admit" />
            </Moment>
            <Moment title="A copy is stopped" text="Scan the same code again and the usher sees when it was used, and by whom." gap="h-16">
              <FakeResult kind="used" />
            </Moment>
            <Moment title="And you count the room" text="A live headcount while the party goes on, and a spreadsheet of the day afterwards." gap="h-32">
              <FakeCount />
            </Moment>
          </DragRow>
        </section>

        {/* ---------------------------------------------------------------- kinds of event: index with preview */}
        <section id="events" className="scroll-mt-20 bg-surface py-24 lg:py-28" aria-labelledby="events-title">
          <div className={`${wrap} ${pad}`}>
            <h2 id="events-title" className="font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl" data-reveal>
              For every kind of gathering
            </h2>
            <p className="mt-5 max-w-[54ch] text-[17px] leading-relaxed" data-reveal>
              The wording on cards and forms follows the event: a couple for a wedding, a celebrant for a birthday, a
              loved one for a burial.
            </p>
            <div className="mt-14">
              <EventIndex />
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- FAQ as reading text */}
        <section id="faq" className={`${wrap} ${pad} grid scroll-mt-20 gap-10 py-24 lg:grid-cols-12 lg:py-28`} aria-labelledby="faq-title">
          <h2 id="faq-title" className="font-serif text-4xl leading-[1.05] tracking-tight lg:col-span-3" data-reveal>
            Good questions
          </h2>
          <div className="text-[17px] leading-[1.6] lg:col-span-8 lg:col-start-5 lg:columns-2 lg:gap-14">
            {FAQ.map(([q, a]) => (
              <p key={q} className="mb-5 break-inside-avoid" data-reveal>
                <span className="font-semibold">{q}</span> {a}
              </p>
            ))}
          </div>
        </section>

        {/* ---------------------------------------------------------------- the reply card */}
        <section id="start" className="relative overflow-hidden bg-[#1c1715] pb-0 pt-24 text-[#faf7f2] lg:min-h-[70svh] lg:pt-32" aria-labelledby="start-title">
          <div className={`${wrap} ${pad} grid gap-12 lg:grid-cols-12`}>
            <p className="self-end text-[1.375rem] leading-snug lg:col-span-4 lg:pb-16">
              Your guests are already on WhatsApp. Your ushers already have phones. All that&apos;s missing is the list.
            </p>
            <div
              className="relative mx-auto -mb-16 w-[92%] rotate-[-1.5deg] bg-[#faf7f2] px-8 pb-24 pt-12 text-center text-[#2b2622] sm:px-12 lg:col-span-6 lg:col-start-7 lg:w-full lg:rotate-2"
            >
              <p className="font-serif text-[17px] italic">Kindly reply</p>
              <h2 id="start-title" className="mt-3 font-serif text-[2rem] leading-tight">
                Start your guest list
              </h2>
              <p className="mx-auto mt-4 max-w-[38ch] text-[17px] leading-relaxed">
                Create a free account, make your first event and send a test invite to yourself in a few minutes.
              </p>
              <Link
                href="/signup"
                className="mt-8 flex h-14 w-full items-center justify-center bg-[#2b2622] text-[17px] font-semibold text-[#faf7f2] transition hover:opacity-90 active:scale-[0.99]"
              >
                Create your free account
              </Link>
              <p className="mt-5 text-[15px]">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold underline underline-offset-4">
                  Log in
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* ---------------------------------------------------------------- footer: the back of the card */}
      <footer className="bg-[#1c1715] px-4 pb-10 pt-16 text-[#2b2622] sm:px-8">
        <div className="edge-scallop mx-auto max-w-[72rem] bg-[#faf7f2] px-7 pb-8 pt-24 sm:px-14">
          <div className="grid gap-12 md:grid-cols-2">
            <div>
              <p className="font-serif text-[2rem] leading-tight">See you at the gate.</p>
              <p className="mt-4 max-w-[40ch] text-[17px] leading-relaxed">
                {APP_NAME} means &ldquo;guests&rdquo; in Italian. It was first made for a friend&apos;s wedding, so that the
                people you invited are the people who get in.
              </p>
            </div>
            <div className="relative flex flex-col gap-3 text-[17px] md:pl-12">
              <div className="absolute right-0 top-0 hidden bg-[#f3e3dc] p-1.5 md:block" aria-hidden>
                <div className="relative h-[117px] w-[88px]">
                  <Image src="/landing/couple-traditional.jpg" alt="" fill sizes="88px" className="object-cover" />
                </div>
              </div>
              <Link href="/signup" className="w-fit underline-offset-4 hover:underline">Create an account</Link>
              <Link href="/login" className="w-fit underline-offset-4 hover:underline">Log in</Link>
              <Link href="/forgot-password" className="w-fit underline-offset-4 hover:underline">Forgot password</Link>
              <a href="#faq" className="w-fit underline-offset-4 hover:underline">Questions</a>
              <Link href="/privacy" className="w-fit underline-offset-4 hover:underline">Privacy policy</Link>
            </div>
          </div>
          <p className="mt-16 text-center text-[13px] leading-relaxed">
            © {new Date().getFullYear()} {APP_NAME} · Guests: open the personal link you were sent to see your invitation.
            <br />
            Photographs from Pexels:{" "}
            {PHOTO_CREDITS.map((c, i) => (
              <span key={c.url}>
                <a href={c.url} className="underline underline-offset-2" target="_blank" rel="noreferrer">
                  {c.title}
                </a>
                {i < PHOTO_CREDITS.length - 1 ? ", " : ""}
              </span>
            ))}
            .
          </p>
        </div>
      </footer>
    </div>
  );
}

// ------------------------------------------------------------------ the moments (interface fragments)

function Moment({ title, text, gap, children }: { title: string; text: string; gap: string; children: React.ReactNode }) {
  return (
    <article className="w-[72vw] max-w-[300px] shrink-0 snap-start sm:w-[280px]" data-reveal>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-ink/75">{text}</p>
      <div className={`${gap} max-sm:h-10`} />
      <div className="aspect-[4/5] overflow-hidden bg-surface ring-1 ring-ink/10" data-ui>
        {children}
      </div>
    </article>
  );
}

const ui = "text-[13px] text-ink";
// The fragments below copy the real app and WhatsApp screens, including their own marks.
const rowLine = "border-t border-ink/10"; // taste-skill-ignore (a real table row)

function Ticks() {
  return (
    <svg viewBox="0 0 20 12" className="h-3 w-5 text-[#53bdeb]" aria-label="read" role="img">
      <path d="M1 6.5l3 3 6-7M8 9.5l1 1 7-8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function BigTick() {
  return (
    <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden>
      <path d="M4.5 12.5l5 5 10-11" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

function BigCross() {
  return (
    <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

function Check({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`ml-1 inline h-[0.8em] w-[0.8em] align-baseline ${className}`} aria-label="arrived" role="img">
      <path d="M2.5 8.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}

function FakeForm() {
  const rows = [
    ["Event name", "Tunde & Bisi's Wedding"],
    ["Kind of event", "Wedding"],
    ["Date", "Sat 12 Dec 2026 · 2:00 PM"],
    ["Venue", "Harbour Point, V.I."],
    ["Dress code", "Royal purple & gold"],
  ];
  return (
    <div className={`${ui} space-y-3 p-5`}>
      <p className="font-serif text-lg">New event</p>
      {rows.map(([l, v]) => (
        <div key={l}>
          <p className="font-medium">{l}</p>
          <p className="mt-1 rounded-md border border-ink/15 px-2.5 py-2">{v}</p>
        </div>
      ))}
    </div>
  );
}

function FakeList() {
  const rows = [
    ["Adaeze Bello", "2", "Bride"],
    ["Chief Okafor", "2", "Groom"],
    ["Aunty Ngozi", "1", "Family"],
    ["Femi Adeyemi", "1", "Friends"],
    ["Halima Musa", "3", "Bride"],
    ["Uncle Segun", "2", "Family"],
    ["Chiamaka Eze", "1", "Friends"],
  ];
  return (
    <div className={`${ui} p-5`}>
      <div className="flex items-center justify-between">
        <p className="font-serif text-lg">Guests</p>
        <span className="rounded-md bg-ink px-2 py-1 text-on-ink">Import Excel</span>
      </div>
      <table className="mt-3 w-full">
        <tbody>
          {rows.map(([n, s, g]) => (
            <tr key={n} className={rowLine}>
              <td className="py-2">{n}</td>
              <td className="py-2 text-center tabular-nums">{s}</td>
              <td className="py-2 text-right text-ink/70">{g}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FakeChat() {
  return (
    <div className="flex h-full flex-col justify-end bg-[#e9e2d6] p-4 text-[13px] text-[#111b21] dark:bg-[#0b141a] dark:text-[#e9edef]">
      <div className="ml-auto max-w-[88%] rounded-lg rounded-tr-none bg-[#d9fdd3] p-3 dark:bg-[#005c4b]">
        <div className="mb-2 overflow-hidden rounded bg-[#f3e3dc] p-3 text-center text-[#2b2622]">
          <p className="text-[13px]">The wedding of</p>
          <p className="font-serif text-base">Tunde & Bisi</p>
        </div>
        <p>Hello Chief Okafor!</p>
        <p className="mt-1.5">You&apos;re invited to Tunde & Bisi&apos;s Wedding. This invite admits 2 people.</p>
        <p className="mt-1.5">Please show the QR code at the gate. It can only be used once.</p>
        <p className="mt-1 flex items-center justify-end gap-1 text-[13px] opacity-70">
          11:42 <Ticks />
        </p>
      </div>
    </div>
  );
}

function FakeUsher() {
  return (
    <div className={`${ui} flex h-full flex-col items-center justify-center gap-3 p-6 text-center`}>
      <LogoMark className="h-8 w-8 text-ink" />
      <p className="font-serif text-lg">Hi Kemi</p>
      <p>Enter your PIN to start scanning for Tunde & Bisi&apos;s Wedding.</p>
      <p className="w-full rounded-lg border border-ink/15 py-3 text-xl tracking-[0.5em]">••••</p>
      <span className="w-full rounded-lg bg-ink py-3 font-semibold text-on-ink">Start scanning</span>
    </div>
  );
}

function FakeResult({ kind }: { kind: "admit" | "used" }) {
  const admit = kind === "admit";
  return (
    <div className={`flex h-full flex-col items-center justify-center p-5 text-center text-white ${admit ? "bg-green-700" : "bg-red-700"}`}>
      {admit ? <BigTick /> : <BigCross />}
      <p className="mt-2 text-2xl font-extrabold">{admit ? "ADMIT" : "ALREADY USED"}</p>
      <p className="mt-2 text-lg font-bold">Adaeze Bello</p>
      <p className="mt-3 rounded-xl bg-white/20 px-4 py-2 text-[15px] font-bold">
        {admit ? "Give 2 wristbands" : "At 2:14 PM by Kemi"}
      </p>
    </div>
  );
}

function FakeCount() {
  return (
    <div className={`${ui} flex h-full flex-col justify-center gap-4 p-6`}>
      <p className="font-serif text-lg">Tunde & Bisi&apos;s Wedding</p>
      <div>
        <p className="text-4xl font-semibold tabular-nums">341</p>
        <p>people inside, of 479 invited</p>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full w-[71%] bg-sage" />
      </div>
      <p>212 of 350 invites used · 4 ushers on duty</p>
      <span className="w-fit rounded-md border border-ink/15 px-2.5 py-1.5">Download CSV</span>
    </div>
  );
}
