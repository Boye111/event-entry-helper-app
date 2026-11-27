import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { ResetForm } from "@/components/PasswordForms";
import { resetAccount } from "@/lib/passwordReset";

export const metadata = { title: "Choose a new password", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Opened from the reset email. Never reveals anything for a wrong or used link. */
export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const account = await resetAccount(token);
  return (
    <AuthShell
      title={account ? "Choose a new password" : "This link has expired"}
      intro={
        account ? (
          <>
            For your account <b>{account.username}</b>. Every other phone and browser will be logged out.
          </>
        ) : undefined
      }
      photo="couple-dance.jpg"
      photoAlt="A bride and groom dancing under warm stage lights"
    >
      {account ? (
        <ResetForm token={token} />
      ) : (
        <div className="space-y-4 text-[17px] leading-relaxed">
          <p>Reset links work once and only for an hour. Ask for a new one and use the newest email.</p>
          <Link
            href="/forgot-password"
            className="inline-flex rounded-full bg-ink px-6 py-3.5 font-semibold text-on-ink transition hover:opacity-90"
          >
            Send a new link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
