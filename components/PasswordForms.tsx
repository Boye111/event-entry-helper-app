"use client";

import Link from "next/link";
import { useState } from "react";
import { PasswordInput, authField } from "./PasswordInput";

const primary =
  "w-full rounded-full bg-ink py-4 text-[17px] font-semibold text-on-ink transition hover:opacity-90 active:scale-[0.99] disabled:opacity-60";
const errorCls = "rounded-xl bg-red-50 px-4 py-3 text-red-700 dark:bg-red-950/50 dark:text-red-300";

/** Step 1 of forgot password: ask for the username or email, then say to check the inbox. */
export function ForgotForm() {
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<null | { emailReady: boolean }>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: id }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError(data?.error || "Could not send. Check your internet and try again.");
    setDone({ emailReady: data.emailReady !== false });
  }

  if (done) {
    return done.emailReady ? (
      <div className="space-y-4 text-[17px] leading-relaxed">
        <p className="rounded-xl bg-green-50 px-4 py-3 text-green-900 dark:bg-green-900/30 dark:text-green-200">
          If an account matches <b>{id}</b>, we&apos;ve emailed it a link to choose a new password.
        </p>
        <p>The link works once and expires in an hour. Check your spam folder if it doesn&apos;t arrive in a few minutes.</p>
        <p>
          <Link href="/login" className="font-semibold underline underline-offset-4">
            Back to log in
          </Link>
        </p>
      </div>
    ) : (
      <div className="space-y-4 text-[17px] leading-relaxed">
        <p className="rounded-xl bg-amber-100 px-4 py-3 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200">
          Password reset by email isn&apos;t switched on yet.
        </p>
        <p>Ask the app owner to reset your password. They will send you a temporary one to log in with.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block">
        <span className="text-[15px] font-medium">Username or email</span>
        <input
          className={authField}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={id}
          onChange={(e) => setId(e.target.value)}
          required
          autoFocus
        />
      </label>
      {error && <p role="alert" className={errorCls}>{error}</p>}
      <button disabled={busy} className={primary}>
        {busy ? "Sending…" : "Email me a reset link"}
      </button>
      <p className="text-center text-[15px] text-ink/75">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  );
}

/** Step 2: from the emailed link, choose a new password (logs in on success). */
export function ResetForm({ token }: { token: string }) {
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password: pw }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      return setError(data?.error || "Could not save. Check your internet and try again.");
    }
    window.location.href = "/dashboard";
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block">
        <span className="text-[15px] font-medium">New password (8 or more characters)</span>
        <PasswordInput value={pw} onChange={setPw} autoComplete="new-password" minLength={8} autoFocus />
      </label>
      <label className="block">
        <span className="text-[15px] font-medium">Repeat new password</span>
        <PasswordInput value={confirm} onChange={setConfirm} autoComplete="new-password" minLength={8} />
      </label>
      {error && <p role="alert" className={errorCls}>{error}</p>}
      <button disabled={busy} className={primary}>
        {busy ? "Saving…" : "Save and log in"}
      </button>
    </form>
  );
}
