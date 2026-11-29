import { z } from "zod";
import { EVENT_TYPE_KEYS } from "./eventTypes";

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

export const guestSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  phone: optText(30),
  email: optText(200)
    .transform((v) => (v ? v.toLowerCase() : null))
    .refine((v) => !v || z.email().safeParse(v).success, "That email address doesn't look right"),
  seats: z.coerce.number().int().min(1, "Seats must be at least 1").max(20, "Max 20 seats"),
  side: optText(30),
  table_no: optText(30),
});

export const eventSchema = z.object({
  name: z.string().trim().min(1, "Give the event a name").max(120),
  type: z.enum(EVENT_TYPE_KEYS, "Choose the kind of event"),
  hosts: optText(120),
  event_date: optText(40).refine((v) => !v || !Number.isNaN(Date.parse(v)), "Invalid date"),
  venue: optText(200),
  dress_code: optText(120),
  note: optText(1000),
  rsvp_enabled: z.boolean().default(true),
});

export const rsvpSchema = z.object({
  status: z.enum(["yes", "no"], "Choose whether you're coming"),
  count: z.coerce.number().int().min(0).max(20).default(1),
  note: optText(300),
});

export const checkinSchema = z.object({
  code: z.string().min(1).max(500),
  /** Only used when the admin scans; ushers are always locked to their own event. */
  eventId: z.coerce.number().int().positive().optional(),
  /** How many of the invite's people are entering now (multi-seat invites). Omitted on a fresh scan. */
  people: z.coerce.number().int().min(1).max(50).optional(),
});

export function firstError(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Invalid input";
}

export const usherSchema = z.object({
  name: z.string().trim().min(1, "Enter the usher's name").max(60, "Max 60 characters"),
  phone: optText(30),
});

export const usherPatchSchema = z.object({ active: z.boolean() });

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(40, "Username is too long")
  .regex(/^[a-z0-9._-]+$/, "Username can only use letters, numbers, dots, dashes and underscores");

export const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(200, "Password is too long");

export const optionalEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(200)
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => !v || z.email().safeParse(v).success, "That email address doesn't look right");

export const requiredEmailSchema = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address"));

export const fullNameSchema = z.string().trim().min(2, "Enter your full name").max(120, "Name is too long");

export const phoneSchema = optText(30).refine(
  (v) => !v || /^\+?[\d\s()-]{7,}$/.test(v),
  "That phone number doesn't look right",
);

export const profileSchema = z.object({
  full_name: optText(120),
  email: optionalEmailSchema,
  phone: phoneSchema,
  business_name: optText(120),
});
