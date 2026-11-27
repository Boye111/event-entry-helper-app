import "server-only";
import { APP_NAME } from "./site";

/**
 * Sends email through Resend's HTTP API (https://resend.com, free tier: 3,000 emails a month).
 * Needs RESEND_API_KEY and EMAIL_FROM (an address on a domain verified in Resend, e.g.
 * "Ospiti <hello@yourdomain.com>"). Without a verified domain Resend only delivers to your own address.
 *
 * Not set up: in development the email is printed in the server terminal so flows can be tested;
 * in production it returns { sent: false } and the caller shows a plain message.
 */
export function emailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;
}

export async function sendEmail(msg: { to: string; subject: string; text: string; html: string }): Promise<{ sent: boolean }> {
  if (!emailConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`\n[email not configured: printing instead]\nTo: ${msg.to}\nSubject: ${msg.subject}\n\n${msg.text}\n`);
    }
    return { sent: false };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [msg.to], subject: msg.subject, text: msg.text, html: msg.html }),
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
export function brandedEmail(o: { heading: string; paragraphs: string[]; button: { label: string; url: string }; footer?: string }) {
  const html = `<!doctype html><html><body style="margin:0;background:#faf7f2;font-family:Helvetica,Arial,sans-serif;color:#2b2622">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td style="font-family:Georgia,serif;font-size:22px;color:#b08d57;padding-bottom:8px">${esc(APP_NAME)}</td></tr>
<tr><td style="font-family:Georgia,serif;font-size:26px;padding-bottom:16px">${esc(o.heading)}</td></tr>
${o.paragraphs.map((p) => `<tr><td style="font-size:16px;line-height:1.5;padding-bottom:12px">${esc(p)}</td></tr>`).join("")}
<tr><td style="padding:12px 0 20px"><a href="${esc(o.button.url)}" style="display:inline-block;background:#2b2622;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:10px">${esc(o.button.label)}</a></td></tr>
<tr><td style="font-size:13px;color:#8a817a;line-height:1.5">If the button doesn't work, copy this link into your browser:<br><span style="word-break:break-all">${esc(o.button.url)}</span></td></tr>
${o.footer ? `<tr><td style="font-size:13px;color:#8a817a;padding-top:16px">${esc(o.footer)}</td></tr>` : ""}
</table></td></tr></table></body></html>`;
  const text = [o.heading, "", ...o.paragraphs, "", `${o.button.label}: ${o.button.url}`, o.footer ? `\n${o.footer}` : ""].join("\n");
  return { html, text };
}
