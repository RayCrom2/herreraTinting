"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

// styles.css .lightbox: click the trigger to see `src` full-screen; click anywhere, press
// Escape, or use the × to close. The trigger's look is up to the caller (children +
// className), so it works for a text link ("View spec sheet") and for a gallery photo.
export default function Lightbox({
  src,
  alt,
  className = "",
  children,
}: {
  src: string;
  alt: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  // Escape closes it, like a normal dialog. Only listens while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[100] grid cursor-zoom-out place-items-center bg-black/90 p-5"
        >
          <button
            type="button"
            aria-label="Close"
            className="absolute top-3.5 right-3.5 z-10 size-8 cursor-pointer rounded-full bg-white/20 text-[20px] leading-none text-white"
          >
            ×
          </button>
          {/* Sized box + fill + object-contain: the whole image fits, whatever its shape. */}
          <div className="relative h-[88vh] w-full">
            <Image src={src} alt={alt} fill sizes="100vw" className="rounded-xl object-contain" />
          </div>
        </div>
      )}
    </>
  );
}
