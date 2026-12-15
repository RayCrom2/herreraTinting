"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../../lib/dal";
import { bookingLinkUrl, createToken, hashToken} from "../../lib/quoteLinks";
import { UUID } from "../../lib/quoteLinks";
import type { LockState } from "../../lib/quote";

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
    return { status: "sent", message: "New booking link created; the old one no longer works. Copy it and email it to the customer.", url: bookingLinkUrl(token) };
}