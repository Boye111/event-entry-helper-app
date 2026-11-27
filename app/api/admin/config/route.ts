import { NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { requireRole } from "@/lib/auth";
import { getAppConfig, setAppConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

const schema = z.object({
  open_signup: z.boolean(),
  max_events: z.number().int().min(0).max(100000),
  max_guests_per_event: z.number().int().min(0).max(100000),
});

export async function GET() {
  const auth = await requireRole("super");
  if (auth.error) return auth.error;
  return NextResponse.json({ config: await getAppConfig() });
}

/** Open sign-up on/off and the default limits for accounts without their own. */
export async function PUT(req: Request) {
  const auth = await requireRole("super");
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter whole numbers for the limits." }, { status: 400 });
  const before = await getAppConfig();
  await setAppConfig(parsed.data);
  const c = parsed.data;
  if (before.open_signup !== c.open_signup) {
    await logActivity(auth.session, c.open_signup ? "opened sign-up to everyone" : "paused open sign-up");
  }
  if (before.max_events !== c.max_events || before.max_guests_per_event !== c.max_guests_per_event) {
    await logActivity(auth.session, "changed the default limits", {
      detail: `${c.max_events} events, ${c.max_guests_per_event} guests per event`,
    });
  }
  return NextResponse.json({ config: c });
}
