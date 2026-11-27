"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordInput, authField } from "./PasswordInput";

/**
 * mode "organiser" = username (or email) + password (organisers and helpers) → `next` or /dashboard
 * mode "super"     = ADMIN_PASSWORD only → /admin
 * mode "usher"     = PIN for the personal scanner link `token` → /scan
 */
export function LoginForm({ mode, token, next }: { mode: "organiser" | "super" | "usher"; token?: string; next?: string }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const endpoint = { organiser: "/api/auth/login", super: "/api/auth/admin", usher: "/api/auth/usher" }[mode];
    const body =
      mode === "organiser" ? { username, password: secret } : mode === "super" ? { password: secret } : { token, pin: secret };
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Login failed");
      router.replace(mode === "organiser" ? next || "/dashboard" : mode === "super" ? "/admin" : "/scan");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed. Check your internet.");
      setBusy(false);
    }
  }

  const usher = mode === "usher";
  return (
    <form onSubmit={submit} className="space-y-5">
      {mode === "organiser" && (
        <label className="block">
          <span className="text-[15px] font-medium">Username or email</span>
          <input
            className={authField}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
          />
        </label>
      )}
      <label className="block">
        <span className="flex items-baseline justify-between text-[15px] font-medium">
          {usher ? "Your PIN" : "Password"}
          {mode === "organiser" && (
            <Link href="/forgot-password" className="text-[15px] font-normal text-ink/70 underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          )}
        </span>
        {usher ? (
          <input
            className={`${authField} text-center tracking-[0.5em]`}
            type="password"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            required
            autoFocus
          />
        ) : (
          <PasswordInput value={secret} onChange={setSecret} autoComplete="current-password" autoFocus={mode !== "organiser"} />
        )}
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
        {busy ? "Checking…" : usher ? "Start scanning" : "Log in"}
      </button>
    </form>
  );
}
