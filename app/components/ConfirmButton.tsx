"use client";

import { useState } from "react";

// A button that asks "are you sure?" inline before it acts, in place of window.confirm.
// Two ways to use it:
//   - With onConfirm: "Yes" calls it. Use for click handlers (startTransition + an action).
//   - Without onConfirm: put it inside a <form>, and "Yes" submits that form.
//     Without JavaScript the first button submits the form directly, so plain forms still work.
export default function ConfirmButton({
  label,
  pendingLabel = "Saving...",
  confirmText,
  confirmLabel = "Yes",
  backLabel = "Go back",
  isPending = false,
  disabled = false,
  onConfirm,
  className,
  confirmClassName = className,
  backClassName = "w-full rounded-full border border-red-500/60 bg-red-500/10 px-5 py-3 font-semibold text-red-400 transition-colors hover:border-red-400 hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-40",
}: {
  label: string;
  pendingLabel?: string;
  confirmText: string;
  confirmLabel?: string;
  backLabel?: string;
  isPending?: boolean;
  disabled?: boolean; // extra reasons to block it, on top of isPending
  onConfirm?: () => void;
  className: string;
  confirmClassName?: string; // styles the pop-up's "Yes" button; defaults to className
  backClassName?: string; // styles the "Go back" button; defaults to the red pill
}) {
  const [confirming, setConfirming] = useState(false);
  const submitsForm = !onConfirm;

  // Close the pop-up when the action finishes (isPending goes true -> false), so the
  // parent's success or error message isn't left hidden behind it. This is React's
  // "adjust state during render" pattern: compare with the last value, update, no effect needed.
  const [wasPending, setWasPending] = useState(isPending);
  if (isPending !== wasPending) {
    setWasPending(isPending);
    if (!isPending) setConfirming(false);
  }

  if (!confirming) {
    return (
      <button
        type={submitsForm ? "submit" : "button"}
        disabled={disabled || isPending}
        onClick={(event) => {
          event.preventDefault(); // with JavaScript, ask first instead of submitting
          setConfirming(true);
        }}
        className={`${className} cursor-pointer`}
      >
        {isPending ? pendingLabel : label}
      </button>
    );
  }

  // Every way of backing out (Go back, the X, a click outside) goes through here.
  // While the action runs it stays open, so the submit button isn't removed mid-submit.
  function close() {
    if (!isPending) setConfirming(false);
  }

  return (
    // Blurred, dimmed backdrop over the whole screen; flex centers the card in it.
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={(event) => {
        // Clicks inside the card bubble up to here too; only close when the backdrop
        // itself was clicked, not something inside the card.
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        // relative: the X below is positioned against the card's corner.
        className="relative w-full max-w-sm space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/60"
      >
        <button
          type="button"
          onClick={close}
          disabled={isPending}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full p-1.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-zinc-300 disabled:opacity-40 cursor-pointer"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
        {/* pr-6 keeps long text from running under the X. */}
        <p className="pr-6 text-base leading-relaxed text-zinc-200">
          {confirmText}
        </p>
        {/* Two equal columns, so both buttons are the same width at any screen size. */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={close}
            autoFocus // the safe choice gets focus, so a stray Enter doesn't confirm
            className={`${backClassName} cursor-pointer`}
          >
            {backLabel}
          </button>
          <button
            type={submitsForm ? "submit" : "button"}
            disabled={disabled || isPending}
            onClick={onConfirm}
            className={`${confirmClassName} cursor-pointer`}
          >
            {isPending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
