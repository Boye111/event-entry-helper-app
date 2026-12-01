/**
 * Small fixed label on every page of the staging copy, so nobody (person or AI tester) mistakes it for the
 * live site. Clicks pass through it; it sits bottom-left, clear of the scanner's buttons.
 */
export function StagingBadge() {
  return (
    <div
      aria-label="Staging site: test copy with fake data"
      className="pointer-events-none fixed bottom-2 left-2 z-[9999] rounded-full bg-amber-400 px-3 py-1 text-xs font-bold tracking-wide text-amber-950 shadow-md"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      STAGING · test data
    </div>
  );
}
