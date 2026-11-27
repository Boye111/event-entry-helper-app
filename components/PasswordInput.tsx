"use client";

import { useState } from "react";

export const authField =
  "mt-1.5 w-full rounded-xl border border-ink/15 bg-surface px-4 py-3.5 text-[17px] text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/30";

/** Password box with a Show / Hide button (typing a password on a phone is easier when you can see it). */
export function PasswordInput({
  value,
  onChange,
  autoComplete,
  autoFocus,
  minLength,
  className = authField,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete: "current-password" | "new-password";
  autoFocus?: boolean;
  minLength?: number;
  className?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input
        className={`${className} pr-20`}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        minLength={minLength}
        autoFocus={autoFocus}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 mt-[3px] -translate-y-1/2 rounded-lg px-3 py-1.5 text-[15px] font-medium text-ink/70 hover:bg-ink/5"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? "Hide" : "Show"}
      </button>
    </span>
  );
}
