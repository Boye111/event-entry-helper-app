"use client";

import Link from "next/link";
import { useState } from "react";
import { PasswordInput, authField } from "./PasswordInput";

type Fields = { fullName: string; username: string; email: string; password: string; confirm: string };

/**
 * New account: from an invite link (`token`: organiser or helper) or open sign-up (no token).
 * After this they log in any time with username (or email) + password.
 */
export function SignupForm({ token }: { token?: string }) {
  const [f, setF] = useState<Fields>({ fullName: "", username: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Fields) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const onInput = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) => set(k)(e.target.value);

  // Suggest a username from the name until they type their own.
  const [userTouched, setUserTouched] = useState(false);
  const suggest = (name: string) =>
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s.-]/g, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .join(".")
      .slice(0, 30);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (f.password !== f.confirm) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, fullName: f.fullName, username: f.username, email: f.email, password: f.password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not create the account.");
      window.location.href = "/dashboard?welcome=1";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the account. Check your internet.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block">
        <span className="text-[15px] font-medium">Full name</span>
        <input
          className={authField}
          autoComplete="name"
          value={f.fullName}
          onChange={(e) => {
            set("fullName")(e.target.value);
            if (!userTouched) set("username")(suggest(e.target.value));
          }}
          required
          minLength={2}
          autoFocus
        />
      </label>
      <label className="block">
        <span className="text-[15px] font-medium">Email</span>
        <input className={authField} type="email" autoComplete="email" value={f.email} onChange={onInput("email")} required />
        <span className="mt-1.5 block text-[13px] text-ink/65">Used to reset your password if you forget it.</span>
      </label>
      <label className="block">
        <span className="text-[15px] font-medium">Username</span>
        <input
          className={authField}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={f.username}
          onChange={(e) => {
            setUserTouched(true);
            set("username")(e.target.value);
          }}
          required
          minLength={3}
        />
        <span className="mt-1.5 block text-[13px] text-ink/65">Letters, numbers, dots, dashes or underscores. You can log in with this or your email.</span>
      </label>
      <label className="block">
        <span className="text-[15px] font-medium">Password (8 or more characters)</span>
        <PasswordInput value={f.password} onChange={set("password")} autoComplete="new-password" minLength={8} />
      </label>
      <label className="block">
        <span className="text-[15px] font-medium">Repeat password</span>
        <PasswordInput value={f.confirm} onChange={set("confirm")} autoComplete="new-password" minLength={8} />
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-700 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </p>
      )}
      <button
        disabled={busy}
        className="w-full rounded-full bg-ink py-4 text-[17px] font-semibold text-on-ink transition hover:opacity-90 active:scale-[0.99] disabled:opacity-60"
      >
        {busy ? "Creating…" : "Create account"}
      </button>
      <p className="text-center text-[13px] text-ink/65">
        We&apos;ll email you a link to confirm your address. By creating an account you agree to our{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          privacy policy
        </Link>
        .
      </p>
      {!token && (
        <p className="text-center text-[15px] text-ink/75">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
            Log in
          </Link>
        </p>
      )}
    </form>
  );
}
