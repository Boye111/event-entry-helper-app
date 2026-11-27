"use client";

import { useEffect } from "react";

/**
 * Plays the entrance of every element marked `data-reveal` once, as it scrolls into view
 * (styles in app/globals.css). Stagger with style={{ "--d": n }}. Without scripts or with reduced
 * motion everything is simply visible. Reaching the bottom of the page shows anything still waiting,
 * so nothing near the end can stay hidden.
 */
export function RevealObserver() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    const showAll = () => els.forEach((el) => el.classList.add("is-in"));
    if (!("IntersectionObserver" in window)) return showAll();

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -4% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));

    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) {
        showAll();
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return null;
}
