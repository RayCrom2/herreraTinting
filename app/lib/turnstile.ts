import "server-only";
import { headers } from "next/headers";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

// Checks a Turnstile token with Cloudflare. Tokens are single-use, so call this once per submission.
// TURNSTILE_HOSTNAMES is a comma-separated allowlist (never include localhost in production).
export async function verifyTurnstile(token: FormDataEntryValue | null, action: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET;
  const hostnames = (process.env.TURNSTILE_HOSTNAMES ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  if (!secret || hostnames.length === 0) {
    console.error("Turnstile is not configured: set TURNSTILE_SECRET and TURNSTILE_HOSTNAMES.");
    return false;
  }
  if (typeof token !== "string" || !token || token.length > 2048) return false;

  const body = new URLSearchParams({ secret, response: token });
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim();
  if (ip) body.set("remoteip", ip);

  try {
    const res = await fetch(SITEVERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return false;
    const result = await res.json();
    return result.success === true && result.action === action && hostnames.includes(result.hostname);
  } catch (error) {
    console.error("Turnstile verification failed:", error);
    return false;
  }
}
