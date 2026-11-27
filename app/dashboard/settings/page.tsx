import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AppearancePicker, EmailStatus, PasswordForm, ProfileForm, ShowGuideButton, TakeTourButton } from "@/components/admin/SettingsForms";
import { card } from "@/components/admin/styles";
import { pageOrganiser } from "@/lib/auth";
import { limitsFor } from "@/lib/config";
import { formatCheckinTime, plural } from "@/lib/format";
import { getOrganiser, missingProfile } from "@/lib/organisers";

export const metadata = { title: "Settings", robots: { index: false } };
export const dynamic = "force-dynamic";

const TABS = [
  ["profile", "Profile"],
  ["security", "Password & security"],
  ["appearance", "Appearance"],
  ["account", "Account & limits"],
  ["help", "Help & guides"],
] as const;
type Tab = (typeof TABS)[number][0];

/** Everything about the logged-in account in one place, one section at a time. */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await pageOrganiser();
  const org = await getOrganiser(session.organiserId!);
  if (!org) redirect("/login");
  const requested = (await searchParams).tab;
  const tab: Tab = TABS.some(([k]) => k === requested) ? (requested as Tab) : "profile";
  const missing = missingProfile(org);

  return (
    <div className="min-h-dvh bg-ivory">
      <AdminHeader />
      <main className="mx-auto max-w-6xl px-4 py-6 lg:py-10">
        <h1 className="font-serif text-3xl">Settings</h1>
        <div className="mt-6 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
          <nav aria-label="Settings sections" className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0">
            {TABS.map(([key, title]) => (
              <Link
                key={key}
                href={`/dashboard/settings?tab=${key}`}
                aria-current={tab === key ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  tab === key ? "bg-ink text-on-ink" : "hover:bg-ink/5"
                }`}
              >
                {title}
                {key === "profile" && missing.length > 0 && (
                  <span className="h-2 w-2 rounded-full bg-amber-500" aria-label="needs attention" />
                )}
              </Link>
            ))}
          </nav>

          <section className="min-w-0 max-w-2xl space-y-5">
            {tab === "profile" && (
              <>
                <Intro title="Profile" text="How you appear to helpers and to the app owner, and how we reach you." />
                {missing.length > 0 && (
                  <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:bg-amber-900/30 dark:text-amber-100">
                    Still missing: <b>{missing.join(", ")}</b>. Fields marked * complete your profile.
                  </p>
                )}
                <EmailStatus verified={!!org.email_verified_at} email={org.email} />
                <ProfileForm
                  username={org.username}
                  initial={{
                    full_name: org.full_name ?? "",
                    email: org.email ?? "",
                    phone: org.phone ?? "",
                    business_name: org.business_name ?? "",
                  }}
                />
              </>
            )}

            {tab === "security" && (
              <>
                <Intro
                  title="Password & security"
                  text="Changing your password logs you out on every other phone and browser. Forgot it? Use “Forgot password” on the login page."
                />
                <PasswordForm />
                <div className={`${card} p-5 text-sm leading-relaxed text-ink/75`}>
                  <p className="font-semibold text-ink">Keeping your events safe</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    <li>Use a password you don&apos;t use anywhere else.</li>
                    <li>Don&apos;t share your login with helpers: invite them from an event&apos;s Team tab instead.</li>
                    <li>Ushers never need your password; each one gets their own scanner link and PIN.</li>
                  </ul>
                  {org.last_login_at && <p className="mt-3">Last login: {formatCheckinTime(org.last_login_at)}</p>}
                </div>
              </>
            )}

            {tab === "appearance" && (
              <>
                <Intro title="Appearance" text="Choose how the app looks on this phone or computer." />
                <AppearancePicker />
                <p className="text-sm text-ink/60">The scanner always uses strong full-screen colours so ushers can read results in sunlight.</p>
              </>
            )}

            {tab === "account" && <AccountTab organiserId={org.id} role={org.role} created={org.created_at} />}

            {tab === "help" && (
              <>
                <Intro title="Help & guides" text="Step-by-step guides for everything in the app." />
                <div className={`${card} space-y-4 p-5`}>
                  <Link href="/dashboard/help" className="block font-semibold underline underline-offset-4">
                    Open the guides
                  </Link>
                  <p className="text-sm text-ink/70">
                    Creating an event, importing guests, designing the card, sending invites, ushers, helpers and the day itself.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <TakeTourButton />
                    <ShowGuideButton />
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function Intro({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="font-serif text-2xl">{title}</h2>
      <p className="mt-1 text-sm text-ink/65">{text}</p>
    </div>
  );
}

async function AccountTab({ organiserId, role, created }: { organiserId: number; role: string; created: string }) {
  const l = await limitsFor(organiserId);
  const pct = l.maxEvents ? Math.min(100, Math.round((l.events / l.maxEvents) * 100)) : 100;
  return (
    <>
      <Intro title="Account & limits" text="What your account can do." />
      <div className={`${card} divide-y divide-ink/10`}>
        <Row k="Account type" v={role === "helper" ? "Helper: works on events you've been added to" : "Organiser: can create events"} />
        <Row k="Member since" v={new Date(created).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })} />
        {role === "organiser" && (
          <div className="p-4">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Events you own</span>
              <span className="tabular-nums">
                {l.events} of {l.maxEvents}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full bg-sage" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
        <Row k="Guests per event" v={`Up to ${plural(l.maxGuestsPerEvent, "guest")}`} />
      </div>
      <p className="text-sm text-ink/60">Need more events or guests? Ask the app owner to raise your limit.</p>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 p-4 text-sm">
      <span className="font-medium">{k}</span>
      <span className="text-ink/70">{v}</span>
    </div>
  );
}
