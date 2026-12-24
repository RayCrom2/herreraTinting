"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../../lib/dal";
import { createToken, hashToken, quoteLinkUrl } from "../../lib/quoteLinks";
import { UUID } from "../../lib/quoteLinks";
import type { LockState } from "../../lib/quote";
import { sendEmail } from "../email";

export async function resendQuote(requestId: string, _prevState: LockState): Promise<LockState> {
    const { supabase } = await requireStaff();

    if (!UUID.test(requestId)) {
        return { status: "error", message: "Malformed requestId was received", url: null };
    }

    const token = createToken();

    // resend_quote revokes the active link and stores the new hash in one transaction.
    const { error } = await supabase.rpc("resend_quote", {
        p_request_id: requestId,
        p_token_hash: hashToken(token),
    });

    if (error) {
        // The function's own messages are safe to show; anything else gets logged.
        if (error.message.includes("not found")) {
        return { status: "error", message: "This quote was not found or was never sent.", url: null };
        }
        if (error.message.includes("already responded")) {
        return { status: "error", message: "Customer already accepted or declined this quote.", url: null };
        }
        console.error("Failed to resend quote:", error);
        return { status: "error", message: "Something went wrong sending the quote. Please try again.", url: null };
    }


    refresh();
    // This is the only time the full link exists; the database keeps just its hash.
    // The old link is already revoked, so from here on every return must hand back the url.
    const url = quoteLinkUrl(token);

    // Read from the database, never from the caller, so the link only goes to the request's own address.
    const { data: req, error: reqError } = await supabase
        .from("quote_requests")
        // quotes(staff_note): the note is saved onto every quote of the request, so any copy will do.
        .select("first_name, email, confirmed_at, quotes ( staff_note )")
        .eq("id", requestId)
        .maybeSingle();

    if (reqError || !req) {
        if (reqError) console.error("Failed to read request for resent quote link email:", reqError);
        return { status: "locked", message: "New quote link created, but the customer's email couldn't be looked up. The old link no longer works, so copy this one and send it to the customer.", url };
    }
    if (!req.email || !req.confirmed_at) {
        return { status: "locked", message: "New quote link created, but the customer's email is missing or not verified. The old link no longer works, so copy this one and send it to the customer.", url };
    }

    const note = req.quotes[0]?.staff_note?.trim() || undefined; // blank note: no note card
    const sent = await sendEmail({ recipient: req.email, recipientName: req.first_name, keyType: "send_quote_link", link: url, note });
    if (!sent) {
        return { status: "locked", message: "New quote link created, but the email couldn't be sent. The old link no longer works, so copy this one and send it to the customer.", url };
    }
    return { status: "sent", message: "New quote link emailed to the customer; the old one no longer works. No further action is needed.", url };
}