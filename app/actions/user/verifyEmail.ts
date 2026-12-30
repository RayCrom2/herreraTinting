"use server";
import type { VerifyState } from "../../lib/quote";
import { hashToken, UUID } from "../../lib/quoteLinks";
import { supabase } from "../../lib/supabase/admin";
import { customerFullName, notifyOwner, sendEmail, type VehicleDetails } from "../email";

// Checks the 6-digit code from the verify email. Called by the code step in QuoteForm.
export async function verifyEmail(
  _prevState: VerifyState,
  formData: FormData,
): Promise<VerifyState> {
  const requestId = String(formData.get("requestId") ?? "");
  const code = String(formData.get("code") ?? "").replace(/\s/g, ""); // "482 913" -> "482913"

  // Anything can be posted to an action, so check the shapes before touching the database.
  if (!UUID.test(requestId)) {
    return { status: "error", message: "Something went wrong. Please submit the form again." };
  }
  if (!/^\d{6}$/.test(code)) {
    return { status: "error", message: "Enter the 6-digit code from your email." };
  }

  const {data, error} = await supabase
  .from("email_verification")
  // quote_requests(...) follows request_id to the request, for the emails below.
  .select("code_hash, attempts, last_sent_at, quote_requests (email, first_name, last_name, phone, vehicle_year, vehicle_make, vehicle_model)")
  .eq("request_id", requestId)
  // request_id points at one request, so the embed is a single object, not an array.
  // The client can't know that without generated types, so the shape is given here.
  .maybeSingle<{
    code_hash: string;
    attempts: number;
    last_sent_at: string;
    quote_requests: { email: string | null; first_name: string; last_name: string | null; phone: string | null } & VehicleDetails;
  }>();

  if (error) {
    console.error("Failed to load email verification:", error);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  // No row: the code was already used (the row is deleted on success) or never created.
  if (!data) {
    return {
      status: "error",
      message: "This code is no longer valid. If you already confirmed your email, you're all set. Otherwise, please submit the form again.",
    };
  }

  // Out of tries: refuse before comparing, so a 6th guess is never checked.
  // >= rather than === so it still holds if the limit in schema.sql is ever lowered.
  if (data.attempts >= 5) {
    return { status: "error", message: "Too many incorrect tries. Please request a new code." };
  }
  // last_sent_at comes back as ISO text, so parse it to milliseconds before subtracting.
  // Expired once more than 10 minutes have passed (the verify email says 10 minutes too).
  const CODE_LIFETIME_MS = 10 * 60 * 1000;
  if (Date.now() - Date.parse(data.last_sent_at) > CODE_LIFETIME_MS) {
    return { status: "error", message: "This code has expired. Please request a new one." };
  }

  // Count this guess. The attempts = what-we-read condition means two guesses sent at once
  // can't both count as the same try: the second matches no row and gets null back.
  const {data: counted, error: updateError} = await supabase
  .from("email_verification")
  .update({attempts: data.attempts + 1})
  .eq("request_id", requestId)
  .eq("attempts", data.attempts)
  .select("request_id") // any column; only there so a missed match comes back as null
  .maybeSingle();

  if (updateError) {
    console.error("Failed to count verification attempt:", updateError);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  // No row: another guess changed attempts after our select. Don't compare this one;
  // the customer can just press Verify again.
  if (!counted) {
    return { status: "error", message: "Please try again." };
  }

  if (hashToken(code) === data.code_hash) {
    // Sets confirmed_at and deletes the verification row in one transaction.
    const { error: confirmError } = await supabase.rpc("confirm_email", { p_request_id: requestId });
    if (confirmError) {
      console.error("Failed to confirm email:", confirmError);
      return { status: "error", message: "Something went wrong. Please try again." };
    }

    // Let them know it worked. The email is already confirmed either way, so a failed send
    // is only logged (sendEmail does that) and doesn't turn this into an error.
    const request = data.quote_requests;
    if (request.email) { // nullable in the schema; always set for website requests
      await sendEmail({
        recipient: request.email,
        recipientName: request.first_name,
        keyType: "verified",
      });
    }

    // Tell the shop someone is waiting. Sent here rather than on submit, so unverified
    // requests don't notify anyone. A failed send is only logged, same as above.
    const ownerSent = await notifyOwner({
      keyType: "owner_new_quote",
      customerName: customerFullName(request.first_name, request.last_name),
      vehicle: request,
      phone: request.phone,
    });
    if (!ownerSent) {
      console.error(`Owner new-quote notification failed for request ${requestId}; the email is still verified.`);
    }

    return { status: "verified", message: "Your email has been verified and your quote is now submitted." };
  }

  // Wrong code. data.attempts is the count from before this guess, so this guess makes it +1.
  const triesLeft = 5 - (data.attempts + 1);
  if (triesLeft === 0) {
    return { status: "error", message: "That code isn't right, and you're out of tries. Please request a new code." };
  }
  return {
    status: "error",
    message: `That code isn't right. You have ${triesLeft} ${triesLeft === 1 ? "try" : "tries"} left.`,
  };
}
