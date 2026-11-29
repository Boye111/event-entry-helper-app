"use client";

import { useEffect, useRef, useState } from "react";
import { useSiteUrl } from "@/components/SiteUrl";
import { shareInvite } from "@/lib/share";
import { joinInvite } from "@/lib/site";
import type { Guest } from "@/lib/types";
import { inviteMessage, normalisePhone, whatsappLink } from "@/lib/whatsapp";
import { errorBox, primaryBtn, secondaryBtn, smallBtn, waBtn } from "./styles";

type Props = { eventId: number; eventTitle: string; guests: Guest[]; onChanged: () => void };

/**
 * Sending invites to many guests at once:
 *  - Email: the server emails everyone with an address, a few at a time, with a progress bar (Gmail allows ~450 a day).
 *  - WhatsApp / other apps: no free way exists for a website to send WhatsApp messages by itself, so this is a queue:
 *    one tap opens the next guest's chat with the message ready, the organiser taps Send, comes back, and the
 *    next guest is already waiting.
 */
export function BulkSend(props: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-xl">Send invites</h2>
        <p className="text-sm text-ink/60">Send to everyone by email in one go, or go through your list on WhatsApp or any other app.</p>
      </div>
      <EmailAll {...props} />
      <hr className="border-ink/10" />
      <Queue {...props} />
    </div>
  );
}

type EmailInfo = { configured: boolean; unsent: number; withEmail: number; leftToday: number };

function EmailAll({ eventId, guests, onChanged }: Props) {
  const [info, setInfo] = useState<EmailInfo | null>(null);
  const [run, setRun] = useState<{ mode: "unsent" | "all"; total: number; sent: number; failed: string[]; done: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stop = useRef(false);

  async function loadInfo() {
    const res = await fetch(`/api/org/events/${eventId}/send`, { cache: "no-store" }).catch(() => null);
    if (res?.ok) setInfo(await res.json());
  }
  useEffect(() => {
    void loadInfo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, guests.length]);

  async function start(mode: "unsent" | "all") {
    if (!info) return;
    const total = mode === "all" ? info.withEmail : info.unsent;
    if (mode === "all" && !confirm(`Email all ${total} guests, including any who already got one?`)) return;
    stop.current = false;
    setError(null);
    let state = { mode, total, sent: 0, failed: [] as string[], done: false };
    setRun(state);
    let after = 0;
    let first = true;
    while (!stop.current) {
      const res = await fetch(`/api/org/events/${eventId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, after, start: first }),
      }).catch(() => null);
      first = false;
      const data = await res?.json().catch(() => null);
      if (!res?.ok) {
        setError(data?.error ?? "Lost the connection. Tap the button again to carry on: guests already emailed are skipped.");
        break;
      }
      state = { ...state, sent: state.sent + data.sent, failed: [...state.failed, ...data.failed] };
      setRun(state);
      after = data.after;
      if (data.remaining === 0) break;
    }
    setRun({ ...state, done: true });
    onChanged();
    void loadInfo();
  }

  const busy = run && !run.done;
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">By email</h3>
      {!info ? (
        <p className="text-sm text-ink/50">Loading…</p>
      ) : !info.configured ? (
        <p className="text-sm text-ink/60">Email isn&apos;t set up on this site yet. Use WhatsApp or other apps below.</p>
      ) : info.withEmail === 0 ? (
        <p className="text-sm text-ink/60">None of your guests has an email address yet. Add an &quot;email&quot; column to your list, or edit guests.</p>
      ) : (
        <>
          <p className="text-sm text-ink/70">
            <b>{info.withEmail}</b> guests have an email · <b>{info.unsent}</b> not emailed yet. Each gets their invite card,
            the event details and a button to their QR code.
          </p>
          <div className="flex flex-wrap gap-2">
            <button className={primaryBtn} disabled={!!busy || info.unsent === 0} onClick={() => void start("unsent")}>
              {info.unsent === 0 ? "Everyone has been emailed" : `Email ${info.unsent} guest${info.unsent === 1 ? "" : "s"}`}
            </button>
            <button className={secondaryBtn} disabled={!!busy} onClick={() => void start("all")}>
              Email all {info.withEmail} again
            </button>
          </div>
          {info.leftToday < info.unsent && (
            <p className="text-xs text-ink/55">
              About {info.leftToday} more emails can go out today (Gmail&apos;s daily limit). The rest can be sent tomorrow.
            </p>
          )}
        </>
      )}
      {run && (
        <div className="space-y-2 rounded-lg bg-ink/5 p-3 text-sm" role="status">
          <div className="h-2 overflow-hidden rounded-full bg-ink/10">
            <div
              className="h-full bg-sage transition-[width]"
              style={{ width: `${run.total ? Math.min(100, Math.round(((run.sent + run.failed.length) / run.total) * 100)) : 100}%` }}
            />
          </div>
          <p>
            {run.done ? "Finished: " : "Sending… "}
            <b>{run.sent}</b> of {run.total} emailed
            {run.failed.length > 0 && `, ${run.failed.length} failed (${run.failed.slice(0, 5).join(", ")}${run.failed.length > 5 ? "…" : ""})`}
          </p>
          {busy && (
            <button className={smallBtn} onClick={() => (stop.current = true)}>
              Stop
            </button>
          )}
        </div>
      )}
      {error && <p className={errorBox}>{error}</p>}
    </section>
  );
}

function Queue({ eventTitle, guests, onChanged }: Props) {
  const base = useSiteUrl();
  const [includeEmailed, setIncludeEmailed] = useState(false);
  // The list is fixed when sending starts, so the 10-second refresh doesn't reorder it under the organiser's thumb.
  const [ids, setIds] = useState<number[] | null>(null);
  const [pos, setPos] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const opened = useRef(false);

  const waiting = guests.filter((g) => !g.invite_shared_at && (includeEmailed || !g.invite_emailed_at));
  const byId = new Map(guests.map((g) => [g.id, g]));
  const current = ids ? byId.get(ids[pos]) : undefined;
  const finished = ids !== null && pos >= ids.length;

  // A guest deleted while the queue is open: move past them.
  const missing = ids !== null && !finished && !current;
  useEffect(() => {
    if (missing) setPos((p) => p + 1);
  }, [missing]);

  // Back from WhatsApp: move on to the next guest by itself.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible" && opened.current) {
        opened.current = false;
        setPos((p) => p + 1);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  async function mark(g: Guest) {
    await fetch(`/api/org/guests/${g.id}/sent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ how: "shared" }),
    }).catch(() => null);
    onChanged();
  }

  if (!ids || finished) {
    return (
      <section className="space-y-3">
        <h3 className="font-semibold">On WhatsApp, Instagram or other apps</h3>
        {finished && <p className="rounded-lg bg-sage/10 p-3 text-sm">Done: you went through all {ids!.length} guests.</p>}
        <p className="text-sm text-ink/70">
          One guest at a time: tap <b>WhatsApp</b> and their chat opens with the invite message ready, tap Send, then come back
          here and the next guest is waiting. <b>Other app…</b> opens your phone&apos;s share menu with the invite card, for
          Instagram, Telegram, SMS and the rest.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeEmailed} onChange={(e) => setIncludeEmailed(e.target.checked)} />
          Include guests who were already emailed
        </label>
        <button
          className={primaryBtn}
          disabled={waiting.length === 0}
          onClick={() => {
            setIds(waiting.map((g) => g.id));
            setPos(0);
          }}
        >
          {waiting.length === 0 ? "Everyone has been sent their invite" : `Start: ${waiting.length} guest${waiting.length === 1 ? "" : "s"} to send`}
        </button>
      </section>
    );
  }

  if (!current) return null;

  const link = joinInvite(base, current.code);
  const message = inviteMessage({ name: current.name, event: eventTitle, link, seats: current.seats });
  const phone = normalisePhone(current.phone);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">
          Guest {pos + 1} of {ids.length}
        </h3>
        <button className={smallBtn} onClick={() => setIds(null)}>
          Stop
        </button>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full bg-sage" style={{ width: `${Math.round((pos / ids.length) * 100)}%` }} />
      </div>
      <div className="rounded-xl p-4 ring-1 ring-ink/10">
        <p className="text-xl font-semibold">{current.name}</p>
        <p className="text-sm text-ink/60">
          {current.phone || "No phone number: WhatsApp will ask you to pick the contact"}
          {current.seats > 1 ? ` · admits ${current.seats}` : ""}
        </p>
        {current.invite_shared_at && <p className="mt-1 text-xs text-sage">Already sent once before.</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a
            className={`${primaryBtn} ${waBtn} col-span-2 !bg-green-600 !text-white`}
            href={whatsappLink(current.phone, message)}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              opened.current = true;
              void mark(current);
            }}
          >
            WhatsApp{phone ? "" : " (pick contact)"}
          </a>
          <button
            className={secondaryBtn}
            onClick={async () => {
              const r = await shareInvite({ code: current.code, name: current.name, message, link });
              if (r === "shared" || r === "copied") {
                await mark(current);
                setNote(r === "copied" ? "Message copied: paste it into the app." : null);
                if (r === "shared") setPos((p) => p + 1);
              }
            }}
          >
            Other app…
          </button>
          <button className={secondaryBtn} onClick={() => setPos((p) => p + 1)}>
            Skip
          </button>
        </div>
        {note && <p className="mt-2 text-xs text-ink/60">{note}</p>}
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <button className={smallBtn} disabled={pos === 0} onClick={() => setPos((p) => Math.max(0, p - 1))}>
          ← Back
        </button>
        <button
          className={smallBtn}
          onClick={async () => {
            await mark(current);
            setPos((p) => p + 1);
          }}
        >
          Already sent: next →
        </button>
      </div>
      <p className="text-xs text-ink/50">The list only shows guests you haven&apos;t sent to yet. Sent guests get a tick in the list.</p>
    </section>
  );
}
