// Client-safe. Step-by-step guides: the Help page shows them all; each screen shows its own as a short tip.
export type Guide = { id: string; title: string; summary: string; steps: string[]; tip?: string };

export const GUIDES: Guide[] = [
  {
    id: "event",
    title: "Create an event",
    summary: "Each event has its own guests, ushers, card, helpers and scanner.",
    steps: [
      "On Your events, tap + New event.",
      "Pick the kind of event (wedding, birthday, burial…). The wording on cards and forms follows it.",
      "Add the title shown on the invite (e.g. the couple: Tunde & Bisi), the date and time, venue and dress code.",
      "Add a couple photo or your flyer. It appears on the invite page, the card and the WhatsApp preview.",
      "Tap Create. You land on the event's guest list. Everything can be changed later under Details.",
    ],
  },
  {
    id: "guests",
    title: "Add your guests",
    summary: "Type them in one by one, or upload an Excel, CSV or PDF list.",
    steps: [
      "Open the event's Guests tab.",
      "To add one guest: tap Add guest, enter the name, phone (WhatsApp) and how many people the invite admits.",
      "To import a list: tap Import list and choose your Excel (.xlsx), CSV or PDF file. Columns: name, phone, email, seats, side/group, table. Download the template if you're starting from scratch.",
      "PDFs are read as well as possible: neat typed tables work best; scanned or photographed lists can't be read. Tap ✕ in the preview to remove lines that aren't guests.",
      "Check the preview. Rows with problems are listed so you can fix the file and try again. Nothing is saved until you confirm.",
      "Use Side (bride, groom, family…) and Table to help ushers seat people.",
    ],
    tip: "One invite can admit several people (seats), together or at different times: the usher picks how many are at the gate, and the same QR lets the rest in later.",
  },
  {
    id: "card",
    title: "Design the invite card",
    summary: "Colours, lettering, frame and your own words. Every guest's card follows it.",
    steps: [
      "Open the event's Invite card tab.",
      "Pick a colour theme, or your own accent colour to match your aso-ebi.",
      "Pick the lettering for the names, and a frame.",
      "Change the greeting (Dear…) and the small line above the title if you like, and add a short line of your own.",
      "Watch the preview, tap See the real card to check the exact image, then Save.",
    ],
  },
  {
    id: "send",
    title: "Send the invites",
    summary: "Each guest gets their own link with their invitation and entry QR code.",
    steps: [
      "To send to everyone: tap Send invites… on the Guests tab. Email all guests with an address in one go (about 450 a day), or go through the list on WhatsApp: tap WhatsApp, tap Send in WhatsApp, come back and the next guest is waiting.",
      "One guest at a time: tap WhatsApp next to a guest. WhatsApp opens with their message and link ready; tap Send.",
      "Instagram, Telegram, SMS or any other app: tap Share… to open your phone's share menu with the invite card. The message is copied too, so paste it in.",
      "Guests you've sent to get a tick, and Send invites only lists those still to send.",
      "Download a guest's card (image) if you'd rather send the picture itself.",
      "Send one to yourself first and open it on your phone to see what guests see.",
    ],
    tip: "Each code lets in only the number of people on the invite. Ask guests not to forward their link: anyone extra is stopped at the gate.",
  },
  {
    id: "ushers",
    title: "Ushers and the scanner",
    summary: "Ushers scan guests in with their own phones. No app to install.",
    steps: [
      "Open the event's Ushers tab and add each usher's name and phone.",
      "Send each usher their private scanner link and PIN (WhatsApp button). The link is only for them.",
      "On the day they open the link, enter the PIN and allow the camera.",
      "Green ADMIT: let them in and give the number of wristbands shown. Red ALREADY USED: don't admit; it shows when and by whom.",
      "Blue HOW MANY NOW?: an invite for several people. Tap how many are at the gate; the rest can come later with the same QR.",
      "The Let in tab shows everyone admitted so far, by any usher (view only). Ushers can switch to other apps between guests: the camera starts again when they come back.",
      "If a guest has no phone, ushers can search by name or phone and check them in by hand.",
      "Lost phone or usher left? Turn them off or give them a new link: their old one stops at once.",
    ],
  },
  {
    id: "team",
    title: "Helpers (your team)",
    summary: "Let a planner, sibling or friend help run one event.",
    steps: [
      "Open the event's Team tab and create a helper invite link.",
      "Send it to them. They create an account (or log in) and the event appears on their dashboard.",
      "Helpers can manage guests, ushers, the card, details and the scanner. Only you can delete the event or change helpers.",
      "Remove a helper any time from the Team tab.",
    ],
  },
  {
    id: "day",
    title: "On the day",
    summary: "A calm gate in four steps.",
    steps: [
      "The day before: do a rehearsal. Add two test guests, scan their cards from two phones, then undo the check-ins.",
      "Make sure ushers have mobile data or a MiFi, charged phones and their PIN.",
      "Download the guest list (CSV) as a backup in case the network is poor.",
      "During the event, watch arrivals on the Guests tab: who is in, when, and which usher admitted them.",
    ],
  },
  {
    id: "after",
    title: "After the event",
    summary: "Keep a record, then tidy up.",
    steps: [
      "Download the guest list with arrival times (CSV) for your records.",
      "Turn off your ushers' links.",
      "Delete the event when you no longer need it. This deletes its guests and ushers too.",
    ],
  },
  {
    id: "account",
    title: "Your account",
    summary: "Profile, password, theme.",
    steps: [
      "Open the menu (your initials, top right) and choose Profile to add your name, email and phone.",
      "Password & security changes your password and logs out your other devices.",
      "Forgot your password? On the login page tap Forgot password and use the link we email you.",
      "Appearance switches between light, dark or your device's setting.",
    ],
  },
];

export function guide(id: string): Guide {
  return GUIDES.find((g) => g.id === id) ?? GUIDES[0];
}
