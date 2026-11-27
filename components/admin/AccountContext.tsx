"use client";

import { createContext, useContext } from "react";

/** The logged-in account, for the header's menu and the profile reminder (set in app/dashboard/layout.tsx). */
export type AccountInfo = {
  displayName: string;
  username: string;
  role: "organiser" | "helper";
  /** What the profile still lacks, e.g. ["phone number"]; empty = complete. */
  missing: string[];
  /** Show the finish-your-profile banner now. */
  remind: boolean;
};

const Ctx = createContext<AccountInfo | null>(null);

export function AccountProvider({ value, children }: { value: AccountInfo | null; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): AccountInfo | null {
  return useContext(Ctx);
}

export function initials(name: string): string {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : (parts[0]?.[1] ?? ""))).toUpperCase() || "?";
}
