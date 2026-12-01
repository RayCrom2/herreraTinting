"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CONTACT, NAV_LINKS } from "../site";
import { QuoteButton } from "./Sheets";
import { buttonClass, Container } from "./ui";

// styles.css .nav. Client component for: the phone menu's open state, the red hairline once
// the page scrolls, and usePathname() to mark the current page.
export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the phone menu is open: lock page scroll, close on Escape, and close if the
  // window widens to the desktop layout (md, 768px) where the menu is inline anyway.
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const wide = window.matchMedia("(min-width: 768px)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  const close = () => setOpen(false);

  // Frosted glass on phones only. A backdrop blur re-blurs whatever scrolls under it every
  // frame, and on a wide screen that strip is ~5x bigger: it made desktop scrolling repaint
  // constantly. From md up the bar is instead a near-solid dark, which looks almost the same.
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 h-12 backdrop-blur-[20px] backdrop-saturate-[1.8] transition-shadow md:bg-[rgb(9_9_11/0.94)] md:[-webkit-backdrop-filter:none] md:[backdrop-filter:none] ${
        open ? "bg-[rgb(9_9_11/0.96)]" : "bg-[rgb(9_9_11/0.78)]"
      } ${open || scrolled ? "shadow-[0_1px_0_rgb(227_22_30/0.45)]" : ""}`}
    >
      <Container className="flex h-full items-center justify-between gap-3 md:justify-start">
        <Link
          href="/"
          onClick={close}
          className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.02em]"
        >
          <Image
            src="/images/logo.webp"
            alt=""
            width={28}
            height={28}
            preload
            className="size-7 rounded-[7px] object-cover shadow-[0_0_0_1px_var(--color-chrome)]"
          />
          Herrera Tinting
        </Link>

        {/* Phones: a full-screen panel under the bar, faded in while open.
            md and up: a plain inline row of small links pushed right. */}
        <nav
          id="site-menu"
          aria-label="Main"
          className={`fixed inset-x-0 top-12 z-[49] h-[calc(100dvh-48px)] overflow-auto bg-page px-5 pt-7 pb-10 transition-[opacity,transform,visibility] duration-300 md:static md:ml-auto md:h-auto md:translate-y-0 md:overflow-visible md:bg-transparent md:p-0 md:opacity-100 md:visible ${
            open
              ? "visible translate-y-0 opacity-100"
              : "invisible -translate-y-2 opacity-0"
          }`}
        >
          <ul className="grid md:flex md:gap-7">
            {NAV_LINKS.map(({ href, label }) => {
              const current = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={close}
                    aria-current={current ? "page" : undefined}
                    className={`block py-3.5 text-[32px] leading-[1.1] font-semibold tracking-[-0.015em] transition-colors md:p-0 md:text-[14px] md:font-normal md:tracking-normal ${
                      current
                        ? "text-brand-hi"
                        : "text-fg md:opacity-80 md:hover:opacity-100"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-7 grid gap-3.5 border-t border-line pt-6 text-[17px] text-muted md:hidden">
            <QuoteButton onClick={close} className="cursor-pointer text-left">
              Get a Quote
            </QuoteButton>
            <a href={CONTACT.phoneHref}>Call {CONTACT.phoneDisplay}</a>
          </div>
        </nav>

        <div className="flex items-center gap-1.5">
          <QuoteButton onClick={close} className={buttonClass(true)}>
            Get a Quote
          </QuoteButton>
          {/* Two lines that cross into an X while the menu is open. */}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="relative size-11 cursor-pointer md:hidden"
          >
            <span
              className={`absolute inset-x-3.5 h-[1.5px] bg-fg transition-all duration-300 ${open ? "top-[22px] rotate-45" : "top-[19px]"}`}
            />
            <span
              className={`absolute inset-x-3.5 h-[1.5px] bg-fg transition-all duration-300 ${open ? "top-[22px] -rotate-45" : "top-[25px]"}`}
            />
          </button>
        </div>
      </Container>
    </header>
  );
}
