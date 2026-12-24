"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../../lib/dal";
import { bookingLinkUrl, createToken, hashToken} from "../../lib/quoteLinks";
import { UUID } from "../../lib/quoteLinks";
import type { LockState } from "../../lib/quote";
import { sendEmail } from "../email";

export async function resendBookingLink(requestId: string, _prevState: LockState): Promise<LockState> {
    const { supabase } = await requireStaff();

    if (!UUID.test(requestId)) {
        return { status: "error", message: "Malformed requestId was received", url: null };
    }

    const token = createToken();

    // resend_booking_link revokes the active link and stores the new hash in one transaction.
    const { error } = await supabase.rpc("resend_booking_link", {
        p_request_id: requestId,
        p_token_hash: hashToken(token),
    });

    if (error) {
        // The function's own messages are safe to show; anything else gets logged.
        if (error.message.includes("not found")) {
        return { status: "error", message: "No accepted quote was found for this request.", url: null };
        }
        if (error.message.includes("already used this booking link")) {
        return { status: "error", message: "Customer already used this booking link.", url: null };
        }
        console.error("Failed to resend booking_link:", error);
        return { status: "error", message: "Something went wrong sending the booking link. Please try again.", url: null };
    }


    refresh();
    // This is the only time the full link exists; the database keeps just its hash.
    // The old link is already revoked, so from here on every return must hand back the url.
    const url = bookingLinkUrl(token);

    // Read from the database, never from the caller, so the link only goes to the request's own address.
    const { data: req, error: reqError } = await supabase
        .from("quote_requests")
        .select("first_name, email, confirmed_at")
        .eq("id", requestId)
        .maybeSingle();

    if (reqError || !req) {
        if (reqError) console.error("Failed to read request for resent booking link email:", reqError);
        return { status: "locked", message: "New booking link created, but the customer's email couldn't be looked up. The old link no longer works, so copy this one and send it to the customer.", url };
    }
    if (!req.email || !req.confirmed_at) {
        return { status: "locked", message: "New booking link created, but the customer's email is missing or not verified. The old link no longer works, so copy this one and send it to the customer.", url };
    }

    const sent = await sendEmail({ recipient: req.email, recipientName: req.first_name, keyType: "send_booking_link", link: url });
    if (!sent) {
        return { status: "locked", message: "New booking link created, but the email couldn't be sent. The old link no longer works, so copy this one and send it to the customer.", url };
    }
    return { status: "sent", message: "New booking link emailed to the customer; the old one no longer works. No further action is needed.", url };
}