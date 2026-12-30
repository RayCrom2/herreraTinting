"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  type Ref,
} from "react";
import { CONTACT } from "../site";
import { buttonClass } from "./ui";

// The new site's two pop-up "sheets" (styles.css dialog.sheet): Get a Quote and Privacy.
// Any button on any page can open them, so the layout wraps everything in <SheetProvider>,
// which renders both <dialog>s once and shares an `open` function through context.
// Uses the browser's own modal <dialog> (showModal): it traps focus, closes on Escape,
// and draws the dimmed ::backdrop for free.

type SheetName = "quote" | "privacy";
const OpenSheet = createContext<(name: SheetName) => void>(() => {});

export function SheetProvider({
  quoteForm,
  children,
}: {
  quoteForm: React.ReactNode; // <QuoteForm />, passed in from the (server) layout
  children: React.ReactNode;
}) {
  const quoteRef = useRef<HTMLDialogElement>(null);
  const privacyRef = useRef<HTMLDialogElement>(null);

  const open = useCallback((name: SheetName) => {
    const dialog = (name === "quote" ? quoteRef : privacyRef).current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // A link ending in #quote (e.g. from Instagram) opens the quote sheet on arrival.
  useEffect(() => {
    if (window.location.hash === "#quote") open("quote");
  }, [open]);

  return (
    <OpenSheet value={open}>
      {children}

      <Sheet ref={quoteRef} id="quote" title="Get a free quote">
        <p className="text-[15px] text-muted pb-2">
          Tell us about your vehicle and we&apos;ll reply fast with pricing for
          ceramic, carbon, or both.
        </p>
        {quoteForm}
      </Sheet>

      <Sheet ref={privacyRef} id="privacy" title="Privacy Policy">
        <div className="space-y-2.5 text-[15px] text-muted">
          <p>
            Herrera Tinting is committed to protecting your privacy. This policy
            explains how we collect, use, and protect your personal information.
          </p>
          <h4 className="pt-2 font-semibold text-fg">Information</h4>
          <p>
            We may collect and store your email address only to contact you and share updates or promotions related to Herrera
            Tinting. We do not sell your information, and we never share it
            with third parties for their own marketing or use.
          </p>
          <p>
            We use a few trusted service providers to run this site:
            Cloudflare protects our forms from spam and bots (it may check
            details like your IP address and browser), Resend delivers our
            emails, and Supabase stores your quote requests. They handle your
            information only to provide these services to us.
          </p>
          <p>
            You can opt out at any time. To stop receiving updates or
            promotions, reply &quot;opt out&quot; to any of our emails.
          </p>
          <h4 className="pt-2 font-semibold text-fg">Contact Us</h4>
          <p>
            Questions about this policy or how we handle your information? Reach
            us at {CONTACT.phoneDisplay} or {CONTACT.email}.
          </p>
        </div>
        {/* method="dialog": submitting closes the dialog it's in, no JavaScript needed. */}
        <form method="dialog">
          <button className={`${buttonClass()} mt-5`}>Close</button>
        </form>
      </Sheet>
    </OpenSheet>
  );
}

// One sheet. Phones: slides up from the bottom, full width. sm and up: a centred card.
function Sheet({
  ref,
  id,
  title,
  children,
}: {
  ref: Ref<HTMLDialogElement>;
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={`${id}-title`}
      // A click that lands on the <dialog> itself (not its content) was on the backdrop.
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="m-0 mt-auto max-h-[94dvh] w-full max-w-full overflow-hidden rounded-t-[28px] border border-line bg-page-2 p-0 font-site text-fg backdrop:bg-black/65 backdrop:backdrop-blur-[6px] open:flex open:animate-sheet-up open:flex-col sm:m-auto sm:max-h-[90dvh] sm:max-w-[640px] sm:rounded-[28px]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 pt-[18px] pb-3.5">
        <h3 id={`${id}-title`} className="text-[21px] font-semibold">
          {title}
        </h3>
        <form method="dialog">
          <button
            aria-label="Close"
            className="size-8 shrink-0 cursor-pointer rounded-full bg-card text-[20px] leading-none text-muted"
          >
            ×
          </button>
        </form>
      </div>
      {/* relative: anything absolutely positioned inside the content scrolls with it,
          instead of being placed against the dialog outside the scrolling area.
          overscroll-contain: reaching the top/bottom doesn't hand the scroll to the
          (locked) page behind, which made the ends of the sheet feel sticky.
          bg-page-2 + will-change-scroll: lets Chrome scroll this on the GPU. On 1x desktop
          screens it won't do that for a scroller without its own solid background, and
          repaints the whole form every frame instead (the sheet's colour was only on the
          <dialog>). Phones (2x-3x screens) were fine either way. */}
      <div className="relative overflow-auto overscroll-contain bg-page-2 px-5 pt-5 pb-8 will-change-scroll">
        {children}
      </div>
    </dialog>
  );
}

// A button that opens the quote sheet. Style it per use with className.
// `onClick` runs first: the header uses it to close the mobile menu.
export function QuoteButton({
  className,
  onClick,
  children,
}: {
  className: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  const open = use(OpenSheet);
  return (
    <button
      type="button"
      onClick={() => {
        onClick?.();
        open("quote");
      }}
      className={className}
    >
      {children}
    </button>
  );
}

export function PrivacyButton({ className }: { className: string }) {
  const open = use(OpenSheet);
  return (
    <button type="button" onClick={() => open("privacy")} className={className}>
      Privacy Policy
    </button>
  );
}
