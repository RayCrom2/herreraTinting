"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../../lib/dal";
import { createToken, hashToken, quoteLinkUrl, UUID } from "../../lib/quoteLinks";
import type { LockState } from "../../lib/quote";
import { sendEmail } from "../email";

export async function lockQuote(_prevState: LockState, formData: FormData): Promise<LockState> {
  const { supabase } = await requireStaff();
  const requestId = String(formData.get("requestId") ?? "");
  
  if (!UUID.test(requestId)) {
    return { status: "error", message: "This quote request couldn't be found.", url: null };
  }

  const token = createToken();

  // send_quote locks the request (sets replied_at) and stores the hash in one transaction.
  const { error } = await supabase.rpc("send_quote", {
    p_request_id: requestId,
    p_token_hash: hashToken(token),
  });

  if (error) {
    // The function's own messages are safe to show; anything else gets logged.
    if (error.message.includes("already sent")) {
      return { status: "error", message: "This quote was already sent.", url: null };
    }
    // Both of send_quote's readiness checks start with "Not ready to send:".
    if (error.message.includes("Not ready to send")) {
      return {
        status: "error",
        message: "Save every install price, the time, and the removal price (if there's removal) first.",
        url: null,
      };
    }
    console.error("Failed to send quote:", error);
    return { status: "error", message: "Something went wrong sending the quote. Please try again.", url: null };
  }

  refresh();
  // This is the only time the full link exists; the database keeps just its hash.
  // From here on the quote is locked, so every return must hand back the url.
  const url = quoteLinkUrl(token);

  // Read from the database, never from the caller, so the link only goes to the request's own address.
  const { data: req, error: reqError } = await supabase
    .from("quote_requests")
    // quotes(staff_note): the note is saved onto every quote of the request, so any copy will do.
    .select("first_name, email, confirmed_at, quotes ( staff_note )")
    .eq("id", requestId)
    .maybeSingle();

  if (reqError || !req) {
    if (reqError) console.error("Failed to read request for quote email:", reqError);
    return { status: "locked", message: "Quote recorded, but the customer's email couldn't be looked up. Copy the link and send it to the customer.", url };
  }

  if (!req.email || !req.confirmed_at) {
    return { status: "locked", message: "Email missing or is not verified, copy the link and manually send to the customer.", url };
  }
  const note = req.quotes[0]?.staff_note?.trim() || undefined; // blank note: no note card
  const sent = await sendEmail({ recipient: req.email, recipientName: req.first_name, keyType: "send_quote_link", link: url, note });

  if (!sent) {
    return { status: "locked", message: "Email was unable to send, copy the link and manually send to the customer.", url };
  }
  return { status: "sent", message: "Quote recorded and sent to the customer, no further action is needed.", url };
}
