"use client";

import Image from "next/image";
import { useState } from "react";
import type { BeforeAfterPair } from "../results";
import { FRAME_GLOW } from "./ui";

// styles.css .ba slider. The "after" photo sits on top, clipped from the left to `position`%,
// so dragging reveals more or less of it.
// The control is a real <input type="range"> stretched invisibly over the photo: dragging,
// tapping and the arrow keys all work without custom pointer code, and screen readers
// announce it as a slider.
export default function BeforeAfter({
  pair,
  sizes = "(min-width: 1280px) 400px, (min-width: 1024px) 33vw, 100vw",
  eager = false,
}: {
  pair: BeforeAfterPair;
  sizes?: string; // how wide the photo shows, so next/image picks the right file size
  eager?: boolean; // on screen when the page opens: load now instead of lazily (LCP)
}) {
  const loading = eager ? "eager" : undefined;
  const [position, setPosition] = useState(50); // percent from the left

  const label =
    "pointer-events-none absolute top-2.5 rounded-full bg-black/45 px-[11px] py-1 text-[12px] font-semibold text-white backdrop-blur-sm";

  return (
    // "reveal": fades up on scroll. Safe on this client component because the class never
    // changes, so React's re-renders (while dragging) don't remove the "in" it gets added.
    <figure className="reveal">
      {/* Outer: the frame and its hover glow (FRAME_GLOW can't be overflow-hidden).
          Inner: clips the photos, labels and handle to the rounded corners. */}
      <div className={`relative rounded-[22px] ${FRAME_GLOW}`}>
      <div className="relative aspect-[2/1] overflow-hidden rounded-[22px] bg-black select-none">
        <Image src={pair.before} alt={`${pair.vehicle} before tint`} fill sizes={sizes} loading={loading} className="object-cover" />
        <Image
          src={pair.after}
          alt={`${pair.vehicle} after tint`}
          fill
          sizes={sizes}
          loading={loading}
          className="object-cover"
          style={{ clipPath: `inset(0 0 0 ${position}%)` }}
        />

        <span className={`${label} left-2.5`}>Before</span>
        <span className={`${label} right-2.5`}>After</span>

        {/* Divider line and its round white handle follow the slider value. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_6px_rgb(0_0_0/0.35)]"
          style={{ left: `${position}%` }}
        >
          <span className="absolute top-1/2 left-1/2 grid size-[38px] -translate-1/2 place-items-center rounded-full bg-white text-[15px] text-page shadow-[0_2px_12px_rgb(0_0_0/0.35)]">
            ⟷
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label={`Before and after: ${pair.vehicle}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      </div>
      <figcaption className="mt-2.5 text-center text-[15px] text-muted">
        <b className="font-semibold text-fg">{pair.vehicle}</b>
      </figcaption>
    </figure>
  );
}
