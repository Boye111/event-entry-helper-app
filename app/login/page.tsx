import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/LoginForm";
import { APP_NAME, safeNext } from "@/lib/site";

export const metadata = { title: "Log in", robots: { index: false } };

/** Organisers and helpers log in here with username (or email) + password. */
export default async function OrganiserLogin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <AuthShell
      title="Welcome back"
      intro="Log in to manage your events, guests and ushers."
      photo="couple-hero.jpg"
      photoAlt="A bride resting her head on her groom's shoulder"
      photoPosition="50% 30%"
    >
      <LoginForm mode="organiser" next={next} />
      <p className="mt-6 text-center text-[15px] text-ink/75">
        New to {APP_NAME}?{" "}
        <Link href="/signup" className="font-semibold text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
      <p className="mt-3 text-center text-[13px] text-ink/60">
        Ushers: open the scanner link the organiser sent you instead.
      </p>
    </AuthShell>
  );
}
