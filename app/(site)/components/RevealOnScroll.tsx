"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Watches every element with className "reveal" and adds "in" the first time at least 8%
// of it is on screen; the CSS in globals.css turns that into a fade up. Renders nothing.
// One observer for the whole page, so the pages themselves stay server components: they
// just add the class. Re-runs on each navigation (pathname), when a new page's elements appear.
export default function RevealOnScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target); // reveal once, then stop watching
          }
        }
      },
      { threshold: 0.08 },
    );
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
