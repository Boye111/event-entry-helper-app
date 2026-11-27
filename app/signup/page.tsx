import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { SignupForm } from "@/components/SignupForm";
import { getActiveSession } from "@/lib/auth";
import { getAppConfig } from "@/lib/config";
import { plural } from "@/lib/format";
import { APP_NAME } from "@/lib/site";

export const metadata = { title: "Create your account" };
export const dynamic = "force-dynamic";

/** Open sign-up from the landing page (when the super admin allows it). Invite links use /signup/[token]. */
export default async function OpenSignupPage() {
  const session = await getActiveSession();
  if (session?.role === "organiser") redirect("/dashboard");
  const cfg = await getAppConfig();

  if (!cfg.open_signup) {
    return (
      <AuthShell title="Sign-ups are paused" intro="New accounts are by invitation only right now.">
        <div className="space-y-4 text-[17px] leading-relaxed">
          <p>If you&apos;re planning an event and would like to use {APP_NAME}, ask the app owner for an invite link.</p>
          <p>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold underline underline-offset-4">
              Log in
            </Link>
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      intro={`Free to start. You can run up to ${plural(cfg.max_events, "event")} with up to ${cfg.max_guests_per_event.toLocaleString("en-NG")} guests each.`}
      steps={[
        "Finish your profile (name, email and phone) so we can reach you.",
        "Create your first event: the date, venue and a photo or flyer.",
        "Design the invite card, add your guests and send yourself a test invite.",
        "Add your ushers and do a quick rehearsal scan before the day.",
      ]}
    >
      <SignupForm />
    </AuthShell>
  );
}
