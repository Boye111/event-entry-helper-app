import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { APP_NAME } from "./site";

/**
 * Sends email, through the first one that is set up:
 *  1. Gmail (GMAIL_USER + GMAIL_APP_PASSWORD): a Google "app password" on your own Gmail. Free, about 500
 *     emails a day, no domain needed. Sender shows as `${APP_NAME} <GMAIL_USER>` unless EMAIL_FROM is set
 *     (Gmail only allows your own address or a verified alias there).
 *  2. Resend (RESEND_API_KEY + EMAIL_FROM): needs a domain verified in Resend, whose DNS you control.
 *
 * Neither set up: in development the email is printed in the server terminal so flows can be tested;
 * in production it returns { sent: false } and the caller shows a plain message.
 */
type Provider = "gmail" | "resend" | null;

function provider(): Provider {
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return "gmail";
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) return "resend";
  return null;
}

export function emailConfigured(): boolean {
  return provider() !== null;
}

/** Gmail stops a personal account after about 500 emails a day; stay safely under it for bulk invites. */
export function dailyBulkLimit(): number {
  return provider() === "gmail" ? 450 : 2000;
}

/** An address people can write to about the app (privacy policy, help). */
export function contactEmail(): string | null {
  return process.env.CONTACT_EMAIL || process.env.GMAIL_USER || null;
}

let gmail: Transporter | null = null;

export async function sendEmail(msg: {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Replies go here (e.g. the organiser) instead of the app's sending address. */
  replyTo?: string | null;
}): Promise<{ sent: boolean }> {
  const via = provider();
  if (!via) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`\n[email not configured: printing instead]\nTo: ${msg.to}\nSubject: ${msg.subject}\n\n${msg.text}\n`);
    }
    return { sent: false };
  }
  if (via === "gmail") {
    try {
      gmail ??= nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        // App passwords are shown with spaces ("abcd efgh ijkl mnop"); Google accepts them without.
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s+/g, "") },
      });
      await gmail.sendMail({
        from: process.env.EMAIL_FROM || `${APP_NAME} <${process.env.GMAIL_USER}>`,
        to: msg.to,
        replyTo: msg.replyTo || undefined,
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      });
      return { sent: true };
    } catch (e) {
      console.error("email: Gmail refused the message", e instanceof Error ? e.message : e);
      gmail = null; // reconnect next time
      return { sent: false };
    }
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [msg.to],
        ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      }),
    });
    if (!res.ok) console.error("email: Resend answered", res.status, (await res.text()).slice(0, 300));
    return { sent: res.ok };
  } catch (e) {
    console.error("email: could not reach Resend", e);
    return { sent: false };
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Simple branded email: a heading, a few paragraphs and one button. Inline styles only (email clients). */
export function brandedEmail(o: {
  heading: string;
  paragraphs: string[];
  button: { label: string; url: string };
  footer?: string;
  /** A picture under the heading (e.g. the invite card), linked to the button's address. */
  image?: { src: string; alt: string };
}) {
  const html = `<!doctype html><html><body style="margin:0;background:#faf7f2;font-family:Helvetica,Arial,sans-serif;color:#2b2622">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td style="font-family:Georgia,serif;font-size:22px;color:#b08d57;padding-bottom:8px">${esc(APP_NAME)}</td></tr>
<tr><td style="font-family:Georgia,serif;font-size:26px;padding-bottom:16px">${esc(o.heading)}</td></tr>
${o.image ? `<tr><td style="padding-bottom:16px"><a href="${esc(o.button.url)}"><img src="${esc(o.image.src)}" alt="${esc(o.image.alt)}" width="416" style="display:block;width:100%;max-width:416px;height:auto;border-radius:12px;border:0"></a></td></tr>` : ""}
${o.paragraphs.map((p) => `<tr><td style="font-size:16px;line-height:1.5;padding-bottom:12px;white-space:pre-line">${esc(p)}</td></tr>`).join("")}
<tr><td style="padding:12px 0 20px"><a href="${esc(o.button.url)}" style="display:inline-block;background:#2b2622;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:10px">${esc(o.button.label)}</a></td></tr>
<tr><td style="font-size:13px;color:#8a817a;line-height:1.5">If the button doesn't work, copy this link into your browser:<br><span style="word-break:break-all">${esc(o.button.url)}</span></td></tr>
${o.footer ? `<tr><td style="font-size:13px;color:#8a817a;padding-top:16px">${esc(o.footer)}</td></tr>` : ""}
</table></td></tr></table></body></html>`;
  const text = [o.heading, "", ...o.paragraphs, "", `${o.button.label}: ${o.button.url}`, o.footer ? `\n${o.footer}` : ""].join("\n");
  return { html, text };
}
