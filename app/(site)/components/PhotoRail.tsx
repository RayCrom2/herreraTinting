"use client";

import { useCallback, useEffect, useRef } from "react";

// The gallery's sideways-scrolling row, which snaps photo by photo. Phones swipe it. With a
// mouse there's no obvious way to scroll sideways, so desktop also gets a hint above the row,
// whose two arrows are real buttons, and the left/right arrow keys.
export default function PhotoRail({ children }: { children: React.ReactNode }) {
  const railRef = useRef<HTMLDivElement>(null);

  // One photo along: the card's width plus the gap (gap-4 = 16px).
  const move = useCallback((direction: 1 | -1) => {
    const rail = railRef.current;
    const card = rail?.firstElementChild;
    if (!rail || !(card instanceof HTMLElement)) return;
    rail.scrollBy({ left: direction * (card.offsetWidth + 16) });
  }, []);

  // By default arrow keys only scroll the row while something in it has focus, which a mouse
  // user wouldn't know. Listen on the whole page, but only act while the row is in view.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; // e.g. Alt+Left is "back"
      if (e.target instanceof HTMLInputElement) return; // the before/after sliders use arrows too
      if (document.querySelector('dialog[open], [role="dialog"]')) return; // a photo or sheet is open

      const rect = railRef.current?.getBoundingClientRect();
      if (!rect) return;
      const middle = rect.top + rect.height / 2;
      if (middle < 0 || middle > window.innerHeight) return;

      e.preventDefault(); // so a focused row doesn't also scroll by itself
      move(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  const keyClass =
    "grid size-9 cursor-pointer place-items-center rounded-lg border border-line bg-card text-[16px] text-fg transition-colors hover:border-brand-hi hover:text-brand-hi focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-hi";

  return (
    <>
      {/* pointer-fine: only with a mouse or trackpad, so phones and tablets don't see it. */}
      <div className="mb-5 hidden items-center justify-center gap-2 px-5 text-[15px] text-muted pointer-fine:flex">
        <button type="button" aria-label="Previous photo" onClick={() => move(-1)} className={keyClass}>
          ←
        </button>
        <button type="button" aria-label="Next photo" onClick={() => move(1)} className={keyClass}>
          →
        </button>
        <span className="ml-1">Use your arrow keys to see more photos</span>
      </div>

      <div
        ref={railRef}
        className="reveal flex snap-x snap-mandatory scroll-px-5 justify-center-safe gap-4 overflow-x-auto px-5 pt-2 pb-10 [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </>
  );
}
