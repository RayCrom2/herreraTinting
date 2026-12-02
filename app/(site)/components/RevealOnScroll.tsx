"use client";

import { useEffect } from "react";

// Watches every element with className "reveal" and adds "in" the first time at least 8%
// of it is on screen; the CSS in globals.css turns that into a fade up. Renders nothing.
// One observer for the whole page, so the pages themselves stay server components: they
// just add the class.
// Render it at the end of each page, not in the layout. Its effect runs once the part of
// the tree it sits in has hydrated; from the layout, that was before the page's content,
// so it added "in" to HTML React hadn't hydrated yet and React flagged the class mismatch.
// Each page mounts its own copy, so navigating to a page starts a fresh observer.
export default function RevealOnScroll() {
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
  }, []);

  return null;
}
