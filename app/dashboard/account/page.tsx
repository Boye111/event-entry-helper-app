import { redirect } from "next/navigation";

/** Old address: account settings now live under Settings. */
export default function AccountPage() {
  redirect("/dashboard/settings");
}
