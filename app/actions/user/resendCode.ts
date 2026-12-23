"use server";
import { randomInt } from "node:crypto";
import type { ResendState } from "../../lib/quote";
import { hashToken, UUID } from "../../lib/quoteLinks";
import { supabase } from "../../lib/supabase/admin";
import { sendEmail } from "../email";

const RESEND_COOLDOWN_MS = 60 * 1000; // matches the countdown in QuoteForm
const MAX_SENDS = 5;                  // matches the codes_sent check in schema.sql

// Emails a new 6-digit code. Called by the "Resend code" button under the code step in QuoteForm.
export async function resendCode(
  _prevState: ResendState,
  formData: FormData,
): Promise<ResendState> {
  const requestId = String(formData.get("requestId") ?? "");

  // Anything can be posted to an action, so check the shape before touching the database.
  if (!UUID.test(requestId)) {
    return { status: "error", message: "Something went wrong. Please submit the form again.", secondsLeft: 0 };
  }

  // code_hash and attempts are read so a failed send can put them back (see the undo below).
  const { data, error } = await supabase
    .from("email_verification")
    .select("code_hash, attempts, codes_sent, last_sent_at, quote_requests (email, first_name)")
    .eq("request_id", requestId)
    // request_id points at one request, so the embed is a single object, not an array.
    .maybeSingle<{
      code_hash: string;
      attempts: number;
      codes_sent: number;
      last_sent_at: string;
      quote_requests: { email: string | null; first_name: string };
    }>();

  if (error) {
    console.error("Failed to load email verification:", error);
    return { status: "error", message: "Something went wrong. Please try again.", secondsLeft: 0 };
  }
  // No row: already verified (the row is deleted on success) or never created.
  if (!data) {
    return {
      status: "error",
      message: "This request can't get a new code. If you already confirmed your email, you're all set. Otherwise, please submit the form again.",
      secondsLeft: 0,
    };
  }

  // Out of sends. >= rather than === so it still holds if the limit in schema.sql is ever lowered.
  if (data.codes_sent >= MAX_SENDS) {
    return {
      status: "error",
      message: "You've reached the limit of new codes. Please submit the form again.",
      secondsLeft: 0,
    };
  }

  // Too soon since the last send. The page's countdown should prevent this, but the server
  // decides; secondsLeft resets the countdown to the real wait.
  const waitedMs = Date.now() - Date.parse(data.last_sent_at);
  if (waitedMs < RESEND_COOLDOWN_MS) {
    const secondsLeft = Math.ceil((RESEND_COOLDOWN_MS - waitedMs) / 1000);
    return {
      status: "error",
      message: `Please wait ${secondsLeft} ${secondsLeft === 1 ? "second" : "seconds"} before requesting a new code.`,
      secondsLeft,
    };
  }

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");

  // Swap in the new code. attempts goes back to 0 so a customer who used up their guesses can
  // try the new code. The codes_sent = what-we-read condition means two clicks at once can't
  // both send: the second matches no row and gets null back.
  const { data: updated, error: updateError } = await supabase
    .from("email_verification")
    .update({
      code_hash: hashToken(code),
      codes_sent: data.codes_sent + 1,
      attempts: 0,
      last_sent_at: new Date().toISOString(),
    })
    .eq("request_id", requestId)
    .eq("codes_sent", data.codes_sent)
    .select("request_id") // any column; only there so a missed match comes back as null
    .maybeSingle();

  if (updateError) {
    console.error("Failed to save new verification code:", updateError);
    return { status: "error", message: "Something went wrong. Please try again.", secondsLeft: 0 };
  }
  // No row: another resend changed codes_sent after our select, and that one sends the email.
  if (!updated) {
    return { status: "error", message: "Please wait a moment and try again.", secondsLeft: RESEND_COOLDOWN_MS / 1000 };
  }

  const request = data.quote_requests;
  const sent = request.email // nullable in the schema; always set for website requests
    ? await sendEmail({ recipient: request.email, recipientName: request.first_name, keyType: "verify", code })
    : false;

  if (!sent) {
    // No email went out, so put the row back the way it was: this try doesn't count toward
    // MAX_SENDS, the previous code still works, and the customer can retry right away.
    // codes_sent = our new value means a later resend's changes are never overwritten.
    const { error: undoError } = await supabase
      .from("email_verification")
      .update({
        code_hash: data.code_hash,
        codes_sent: data.codes_sent,
        attempts: data.attempts,
        last_sent_at: data.last_sent_at,
      })
      .eq("request_id", requestId)
      .eq("codes_sent", data.codes_sent + 1);

    if (undoError) {
      // The new code is saved but was never emailed; after the wait they can resend.
      console.error("Failed to undo verification code after a failed send:", undoError);
      return {
        status: "error",
        message: "We couldn't send a new code. Please try again in a minute.",
        secondsLeft: RESEND_COOLDOWN_MS / 1000,
      };
    }
    return { status: "error", message: "We couldn't send a new code. Please try again.", secondsLeft: 0 };
  }

  return { status: "sent", message: "We sent a new code to your email.", secondsLeft: RESEND_COOLDOWN_MS / 1000 };
}
