"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PasswordInput } from "@/components/PasswordInput";
import { startTour } from "./Tour";
import { getThemeChoice, setThemeChoice, type ThemeChoice } from "@/lib/theme";
import { card, errorBox, input, label, primaryBtn, secondaryBtn } from "./styles";

const okBox = "rounded-lg bg-green-50 px-4 py-2 text-sm text-green-800 dark:bg-green-900/30 dark:text-green-300";

type Msg = { ok: boolean; text: string } | null;

async function send(url: string, method: string, body: object): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  return res?.ok ? { ok: true } : { ok: false, error: data?.error || "Could not save. Check your internet." };
}

export type ProfileValues = { full_name: string; email: string; phone: string; business_name: string };

/** Name, email, phone and (optional) business name. */
export function ProfileForm({ initial, username }: { initial: ProfileValues; username: string }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof ProfileValues) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setMsg(null);
    setF({ ...f, [k]: e.target.value });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await send("/api/org/account", "PATCH", f);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: "Profile saved." } : { ok: false, text: r.error! });
    if (r.ok) router.refresh();
  }

  const missing = (v: string) => (!v.trim() ? "border-amber-400 dark:border-amber-500" : "");
  return (
    <form onSubmit={submit} className={`${card} space-y-4 p-5 sm:p-6`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Full name <span className="text-amber-700 dark:text-amber-300">*</span>
          <input className={`${input} mt-1 ${missing(f.full_name)}`} autoComplete="name" value={f.full_name} onChange={set("full_name")} />
        </label>
        <label className={label}>
          Username
          <input className={`${input} mt-1 bg-ink/5 text-ink/60`} value={username} disabled />
          <span className="mt-1 block text-xs font-normal text-ink/55">Usernames can&apos;t be changed.</span>
        </label>
        <label className={label}>
          Email <span className="text-amber-700 dark:text-amber-300">*</span>
          <input className={`${input} mt-1 ${missing(f.email)}`} type="email" autoComplete="email" value={f.email} onChange={set("email")} />
          <span className="mt-1 block text-xs font-normal text-ink/55">For password resets. You can also log in with it.</span>
        </label>
        <label className={label}>
          Phone (WhatsApp) <span className="text-amber-700 dark:text-amber-300">*</span>
          <input className={`${input} mt-1 ${missing(f.phone)}`} type="tel" autoComplete="tel" placeholder="0803 123 4567" value={f.phone} onChange={set("phone")} />
        </label>
        <label className={`${label} sm:col-span-2`}>
          Business or planner name <span className="font-normal text-ink/50">(optional)</span>
          <input className={`${input} mt-1`} autoComplete="organization" placeholder="e.g. Golden Hour Events" value={f.business_name} onChange={set("business_name")} />
        </label>
      </div>
      {msg && <p className={msg.ok ? okBox : errorBox}>{msg.text}</p>}
      <button disabled={busy} className={primaryBtn}>
        {busy ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

/** Change password: logs out every other phone and browser. */
export function PasswordForm() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (next !== confirm) return setMsg({ ok: false, text: "The two new passwords don't match." });
    setBusy(true);
    const r = await send("/api/org/account/password", "POST", { currentPassword: cur, newPassword: next });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error! });
    setCur("");
    setNext("");
    setConfirm("");
    setMsg({ ok: true, text: "Password changed. Other phones and browsers have been logged out." });
  }

  const field = `${input} mt-1`;
  return (
    <form onSubmit={submit} className={`${card} space-y-4 p-5 sm:p-6`}>
      <label className={label}>
        Current password
        <PasswordInput className={field} value={cur} onChange={setCur} autoComplete="current-password" />
      </label>
      <label className={label}>
        New password <span className="font-normal text-ink/50">(8 or more characters)</span>
        <PasswordInput className={field} value={next} onChange={setNext} autoComplete="new-password" minLength={8} />
      </label>
      <label className={label}>
        Repeat new password
        <PasswordInput className={field} value={confirm} onChange={setConfirm} autoComplete="new-password" minLength={8} />
      </label>
      {msg && <p className={msg.ok ? okBox : errorBox}>{msg.text}</p>}
      <button disabled={busy} className={primaryBtn}>
        {busy ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}

/** Light, dark or follow the device. Saved on this phone / browser. */
export function AppearancePicker() {
  const [choice, setChoice] = useState<ThemeChoice>("system");
  useEffect(() => setChoice(getThemeChoice()), []);
  const options: [ThemeChoice, string, string, [string, string, string]][] = [
    ["light", "Light", "Ivory pages, dark text.", ["#faf7f2", "#ffffff", "#2b2622"]],
    ["dark", "Dark", "Easier on the eyes at night.", ["#131110", "#1e1b19", "#f1ebe4"]],
    ["system", "Same as my device", "Follows your phone or laptop setting.", ["#faf7f2", "#1e1b19", "#b08d57"]],
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
      {options.map(([key, title, text, [a, b, c]]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={choice === key}
          onClick={() => {
            setThemeChoice(key);
            setChoice(key);
          }}
          className={`${card} p-4 text-left transition ${choice === key ? "ring-2 ring-gold" : "hover:ring-ink/25"}`}
        >
          <span className="flex h-16 overflow-hidden rounded-lg ring-1 ring-ink/10">
            <span className="flex-1" style={{ background: a }} />
            <span className="flex-1" style={{ background: b }} />
            <span className="w-6" style={{ background: c }} />
          </span>
          <span className="mt-3 block font-semibold">{title}</span>
          <span className="block text-sm text-ink/60">{text}</span>
        </button>
      ))}
    </div>
  );
}

/** Bring back the getting-started checklist on the events page. */
export function ShowGuideButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className={secondaryBtn}
      onClick={async () => {
        setBusy(true);
        await send("/api/org/account/prefs", "POST", { guideHidden: false });
        router.push("/dashboard");
      }}
    >
      {busy ? "One moment…" : "Show the getting-started guide again"}
    </button>
  );
}

/** Restart the welcome tour (it opens on the events page). */
export function TakeTourButton() {
  return (
    <button
      type="button"
      className={secondaryBtn}
      onClick={async () => {
        await send("/api/org/account/prefs", "POST", { tourSeen: false });
        startTour("home");
      }}
    >
      Take the welcome tour
    </button>
  );
}

/** Email confirmation status next to the profile, with a resend button. */
export function EmailStatus({ verified, email }: { verified: boolean; email: string | null }) {
  const [state, setState] = useState<string | null>(null);
  if (!email) return null;
  if (verified) return <p className="text-sm text-green-700 dark:text-green-300">✓ {email} is confirmed.</p>;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-950 dark:bg-sky-900/30 dark:text-sky-100">
      <span className="mr-auto">
        <b>{email}</b> isn&apos;t confirmed yet.
      </span>
      <button
        type="button"
        className="rounded-lg bg-sky-900 px-3 py-1.5 font-semibold text-white dark:bg-sky-200 dark:text-sky-950"
        onClick={async () => {
          setState("Sending…");
          const r = await send("/api/org/account/verify", "POST", {});
          setState(r.ok ? "Sent. Check your inbox and spam folder." : r.error!);
        }}
      >
        Send confirm link
      </button>
      {state && <p className="w-full">{state}</p>}
    </div>
  );
}
