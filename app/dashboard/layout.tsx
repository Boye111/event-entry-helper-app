import { AccountProvider, type AccountInfo } from "@/components/admin/AccountContext";
import { getActiveSession } from "@/lib/auth";
import { emailConfigured } from "@/lib/email";
import { displayName, getOrganiser, missingProfile, remindProfile } from "@/lib/organisers";

/** Loads the logged-in account once for every /dashboard page (header menu, profile reminder). */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getActiveSession();
  let account: AccountInfo | null = null;
  if (session?.role === "organiser" && session.organiserId) {
    const o = await getOrganiser(session.organiserId);
    if (o) {
      account = {
        displayName: displayName(o),
        username: o.username,
        role: o.role,
        missing: missingProfile(o),
        remind: remindProfile(o),
        unverifiedEmail:
          o.email && !o.email_verified_at && (emailConfigured() || process.env.NODE_ENV !== "production") ? o.email : null,
        tourDue: !o.tour_seen_at,
      };
    }
  }
  return <AccountProvider value={account}>{children}</AccountProvider>;
}
