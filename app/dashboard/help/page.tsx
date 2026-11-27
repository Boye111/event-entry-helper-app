import Link from "next/link";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { TakeTourButton } from "@/components/admin/SettingsForms";
import { card } from "@/components/admin/styles";
import { pageOrganiser } from "@/lib/auth";
import { GUIDES } from "@/lib/guides";

export const metadata = { title: "Help & guides", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Every guide on one page, with a contents list. */
export default async function HelpPage() {
  await pageOrganiser();
  return (
    <div className="min-h-dvh bg-ivory">
      <AdminHeader />
      <main className="mx-auto max-w-6xl px-4 py-6 lg:py-10">
        <h1 className="font-serif text-3xl">Help & guides</h1>
        <p className="mt-1 text-ink/65">Step by step, from your first event to the last guest through the gate.</p>
        <div className="mt-4">
          <TakeTourButton />
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
          <nav aria-label="Guides" className="lg:sticky lg:top-24 lg:self-start">
            <ul className="flex flex-wrap gap-1 lg:flex-col">
              {GUIDES.map((g) => (
                <li key={g.id}>
                  <a href={`#${g.id}`} className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-ink/5">
                    {g.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="max-w-2xl space-y-5">
            {GUIDES.map((g) => (
              <section key={g.id} id={g.id} className={`${card} scroll-mt-24 p-5 sm:p-6`}>
                <h2 className="font-serif text-2xl">{g.title}</h2>
                <p className="mt-1 text-sm text-ink/65">{g.summary}</p>
                <ol className="mt-4 space-y-3">
                  {g.steps.map((s, i) => (
                    <li key={s} className="flex gap-3 leading-snug">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blush text-sm font-semibold text-gold">
                        {i + 1}
                      </span>
                      <span className="pt-1">{s}</span>
                    </li>
                  ))}
                </ol>
                {g.tip && <p className="mt-4 rounded-lg bg-ink/5 px-4 py-3 text-sm">Tip: {g.tip}</p>}
              </section>
            ))}
            <p className="text-sm text-ink/60">
              Still stuck? Ask the app owner, or check your{" "}
              <Link href="/dashboard/settings" className="underline underline-offset-4">
                settings
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
