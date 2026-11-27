"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A sideways row that scrolls with a finger, a trackpad or the two buttons, with a bar that shows how far
 * along you are. Children are the columns.
 */
export function DragRow({ heading, children }: { heading: React.ReactNode; children: React.ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setProgress(max > 0 ? el.scrollLeft / max : 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const step = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * 312, behavior: "smooth" });

  return (
    <div>
      <div className="mx-auto flex max-w-[90rem] items-end justify-between gap-6 px-5 sm:px-8">
        {heading}
        <div className="hidden gap-2 sm:flex">
          {([-1, 1] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => step(dir)}
              aria-label={dir < 0 ? "Previous step" : "Next step"}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-on-ink transition hover:opacity-85 active:scale-95 disabled:opacity-30"
              disabled={dir < 0 ? progress <= 0.001 : progress >= 0.999}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                <path d={dir < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-[90rem] px-5 sm:px-8">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
          <div className="h-full origin-left rounded-full bg-ink transition-transform duration-150" style={{ transform: `scaleX(${Math.max(0.08, progress)})` }} />
        </div>
      </div>
      <div
        ref={row}
        className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-4 sm:gap-8 sm:px-8 sm:[scroll-padding-inline:2rem] [scroll-padding-inline:1.25rem]"
        tabIndex={0}
        aria-label="Steps, scroll sideways"
      >
        {children}
      </div>
    </div>
  );
}
