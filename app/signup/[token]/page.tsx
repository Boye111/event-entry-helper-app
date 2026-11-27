import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { JoinEventButton } from "@/components/JoinEventButton";
import { SignupForm } from "@/components/SignupForm";
import { getActiveSession } from "@/lib/auth";
import { inviteInfo } from "@/lib/invites";

export const metadata = { title: "Join", robots: { index: false } };
export const dynamic = "force-dynamic";

const closed: Record<string, string> = {
  used: "This invite link has already been used.",
  expired: "This invite link has expired.",
  revoked: "This invite link was cancelled.",
};

/**
 * Invite links from the super admin (become an organiser) or from an organiser (help with one event).
 * Someone already logged in can accept a helper invite with one tap.
 */
export default async function SignupPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await inviteInfo(token);
  const helper = !!invite?.event_name;
  const session = await getActiveSession();
  const loggedIn = session?.role === "organiser" ? session.name : null;

  if (invite?.status !== "open") {
    return (
      <AuthShell title={helper ? "Join the team" : "Create your account"}>
        <div className="space-y-4">
          <p className="rounded-xl bg-amber-100 px-4 py-3 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
            {invite ? closed[invite.status] : "This invite link isn't valid."}
          </p>
          <p className="text-[17px] leading-relaxed">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold underline underline-offset-4">
              Log in
            </Link>
            . Otherwise ask for a new invite link, or{" "}
            <Link href="/signup" className="font-semibold underline underline-offset-4">
              create an account
            </Link>
            .
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={helper ? "Join the team" : "Create your account"}
      intro={
        helper ? (
          <>
            {invite.invited_by ? <b>{invite.invited_by}</b> : "The organiser"} invited you to help run{" "}
            <b>{invite.event_name}</b>: guests, ushers and the gate scanner.
          </>
        ) : (
          "You've been invited to run your events here. You'll log in with your username or email and password."
        )
      }
      steps={
        helper
          ? [
              "Create your account (or log in if you already have one).",
              `${invite.event_name} appears on your dashboard straight away.`,
              "Add guests, send invites and look after the ushers with the organiser.",
            ]
          : [
              "Finish your profile so we can reach you.",
              "Create your first event and design its invite card.",
              "Add guests, send invites and add your ushers.",
            ]
      }
    >
      {helper && loggedIn ? (
        <JoinEventButton token={token} username={loggedIn} />
      ) : (
        <>
          <SignupForm token={token} />
          <p className="mt-6 text-center text-[15px] text-ink/75">
            Already have an account?{" "}
            <Link href={`/login?next=/signup/${token}`} className="font-semibold text-ink underline underline-offset-4">
              {helper ? "Log in to join" : "Log in"}
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
