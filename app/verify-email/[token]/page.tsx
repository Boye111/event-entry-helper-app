import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { logActivity } from "@/lib/activity";
import { confirmEmail } from "@/lib/emailVerify";

export const metadata = { title: "Confirm your email", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Opened from the confirm email. Works once; works whether or not the person is logged in. */
export default async function VerifyEmailPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const done = await confirmEmail(token);
  if (done) await logActivity({ kind: "organiser", id: null, name: done.username }, "confirmed their email");
  return (
    <AuthShell
      title={done ? "Email confirmed" : "This link doesn't work any more"}
      photo="couple-hero.jpg"
      photoAlt="A bride resting her head on her groom's shoulder"
      photoPosition="50% 30%"
    >
      {done ? (
        <div className="space-y-5 text-[17px] leading-relaxed">
          <p>
            Thank you. <b>{done.email}</b> is confirmed for <b>{done.username}</b>. You can use it to log in and to reset
            your password.
          </p>
          <Link href="/dashboard" className="inline-flex rounded-full bg-ink px-6 py-3.5 font-semibold text-on-ink transition hover:opacity-90">
            Go to your events
          </Link>
        </div>
      ) : (
        <div className="space-y-4 text-[17px] leading-relaxed">
          <p>
            Confirm links work once, for 48 hours, and only for the email address they were sent to. If your email is
            already confirmed there is nothing more to do.
          </p>
          <p>
            Otherwise log in and tap <b>Resend email</b> on the reminder at the top of the page.
          </p>
          <Link href="/login" className="inline-flex rounded-full bg-ink px-6 py-3.5 font-semibold text-on-ink transition hover:opacity-90">
            Log in
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
