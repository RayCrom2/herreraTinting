"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

const SITE_KEY = "0x4AAAAAAHH6IFTFyQxGTvQj";

// "pending": no token yet (still checking, or the last one was used or expired).
// "ready": the form has a token to submit. "error": the widget couldn't load or run.
export type TurnstileStatus = "pending" | "ready" | "error";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action: string;
          callback: () => void;
          "expired-callback": () => void;
          "timeout-callback": () => void;
          "error-callback": () => void;
          "unsupported-callback": () => void;
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

// Cloudflare's bot check. It adds a hidden "cf-turnstile-response" input to the enclosing form,
// which the server action verifies (lib/turnstile.ts). `action` must match the one checked there.
export default function Turnstile({
  action,
  resetKey,
  onStatusChange,
}: {
  action: string;
  resetKey: unknown;
  onStatusChange: (status: TurnstileStatus) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    if (!scriptReady || !containerRef.current || !window.turnstile) return;
    const id = window.turnstile.render(containerRef.current, {
      sitekey: SITE_KEY,
      action,
      callback: () => onStatusChange("ready"),
      // Turnstile fetches a new token on its own after these, so wait for the next callback.
      "expired-callback": () => onStatusChange("pending"),
      "timeout-callback": () => onStatusChange("pending"),
      // Turnstile keeps retrying after an error; a success later still calls `callback`.
      "error-callback": () => onStatusChange("error"),
      "unsupported-callback": () => onStatusChange("error"),
    });
    widgetId.current = id;
    return () => {
      window.turnstile?.remove(id);
      widgetId.current = undefined;
    };
  }, [scriptReady, action, onStatusChange]);

  // Tokens are single-use, so every submission (resetKey changes) needs a fresh one for the next try.
  useEffect(() => {
    if (!widgetId.current) return;
    window.turnstile?.reset(widgetId.current);
    onStatusChange("pending");
  }, [resetKey, onStatusChange]);

  return (
    <>
      {/* onReady also fires on remount once the script is already loaded. onError covers
          ad blockers and networks that block Cloudflare. */}
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setScriptReady(true)}
        onError={() => onStatusChange("error")}
      />
      <div ref={containerRef} className="flex justify-center" />
    </>
  );
}
