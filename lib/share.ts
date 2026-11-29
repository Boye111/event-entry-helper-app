/**
 * Phone share sheet for an invite (client only). Instagram, Telegram, SMS, Snapchat, Messenger and every other app
 * on the phone appear there. No website can post straight into an Instagram DM, so this is the way in.
 *
 * Shares the guest's card image (with the QR on it) when the phone can share files, plus the message. Many apps
 * (Instagram especially) drop the text when an image is shared, so the message is copied first: the organiser
 * pastes it into the chat. Returns what happened so the button can say so.
 */
export type ShareResult = "shared" | "copied" | "cancelled" | "unsupported";

export async function shareInvite(opts: { code: string; name: string; message: string; link: string }): Promise<ShareResult> {
  const copied = await navigator.clipboard?.writeText(opts.message).then(
    () => true,
    () => false,
  );
  if (typeof navigator.share !== "function") return copied ? "copied" : "unsupported";

  let files: File[] | undefined;
  try {
    const res = await fetch(`/api/card/${opts.code}`);
    if (res.ok) {
      const file = new File([await res.blob()], `invite-${opts.name.replace(/[^\w-]+/g, "-")}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) files = [file];
    }
  } catch {
    /* no image: share the link only */
  }

  try {
    await navigator.share(files ? { files, text: opts.message } : { text: opts.message, url: opts.link });
    return "shared";
  } catch (e) {
    return (e as Error).name === "AbortError" ? "cancelled" : copied ? "copied" : "unsupported";
  }
}
