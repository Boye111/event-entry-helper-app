import "server-only";
import { brandedEmail, sendEmail } from "./email";
import { formatEventDate, formatEventTime } from "./format";
import { siteUrl, inviteUrl } from "./siteUrl";
import type { EventDetails, Guest } from "./types";

/**
 * A guest's invitation by email: their card image (with the QR on it), the event details and a button to their
 * invite page. Replies go to the event owner when they have an email, not to the app's sending address.
 */
export async function sendInviteEmail(o: { event: EventDetails; title: string; guest: Guest; replyTo: string | null }) {
  const { event, title, guest } = o;
  if (!guest.email) return { sent: false };
  const link = inviteUrl(guest.code);
  const when = [formatEventDate(event.event_date), formatEventTime(event.event_date)].filter(Boolean).join(", ") || null;
  const details = [when, event.venue, event.dress_code && `Dress code: ${event.dress_code}`].filter(Boolean).join("\n");
  const { html, text } = brandedEmail({
    heading: `You're invited, ${guest.name}`,
    image: { src: `${siteUrl()}/api/card/${guest.code}`, alt: `Invitation card for ${guest.name}` },
    paragraphs: [
      `You're invited to ${title}.${guest.seats > 1 ? ` This invite admits ${guest.seats} people.` : ""}`,
      ...(details ? [details] : []),
      guest.seats > 1
        ? `Open your invitation for your entry QR code and show it at the gate. It lets in ${guest.seats} people in total, together or at different times.`
        : "Open your invitation for your entry QR code and show it at the gate. It works once, so please don't share it.",
    ],
    button: { label: "Open my invitation", url: link },
    footer: o.replyTo ? "Questions? Just reply to this email." : undefined,
  });
  return sendEmail({ to: guest.email, subject: `Your invitation: ${title}`, html, text, replyTo: o.replyTo });
}
