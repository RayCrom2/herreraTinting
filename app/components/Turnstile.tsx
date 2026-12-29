"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

const SITE_KEY = "0x4AAAAAAHH6IFTFyQxGTvQj";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: { sitekey: string; action: string }) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

// Cloudflare's bot check. It adds a hidden "cf-turnstile-response" input to the enclosing form,
// which the server action verifies (lib/turnstile.ts). `action` must match the one checked there.
export default function Turnstile({ action, resetKey }: { action: string; resetKey: unknown }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    if (!scriptReady || !containerRef.current || !window.turnstile) return;
    const id = window.turnstile.render(containerRef.current, { sitekey: SITE_KEY, action });
    widgetId.current = id;
    return () => {
      window.turnstile?.remove(id);
      widgetId.current = undefined;
    };
  }, [scriptReady, action]);

  // Tokens are single-use, so every submission (resetKey changes) needs a fresh one for the next try.
  useEffect(() => {
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
  }, [resetKey]);

  return (
    <>
      {/* onReady also fires on remount once the script is already loaded. */}
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setScriptReady(true)}
      />
      <div ref={containerRef} className="flex justify-center" />
    </>
  );
}
