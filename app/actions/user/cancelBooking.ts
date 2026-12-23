"use server";
import { refresh } from "next/cache";
import { supabase as admin } from "../../lib/supabase/admin";
import { hashToken, TOKEN } from "../../lib/quoteLinks";
import { customerFullName, notifyOwner } from "../email";

export type CancelState = { message: string | null };

// Public action: anyone can call it, so the booking is found from the token, never from an id
// the page sends. Cancelling only sets status = 'cancelled'; the link stays 'used', so it can't rebook.
export async function cancelBooking(_prevState: CancelState, formData: FormData): Promise<CancelState> {
  const token = String(formData.get("token") ?? "");
  if (!TOKEN.test(token)) return { message: "This booking link isn't valid." };

  const { data: link, error: linkError } = await admin
    .from("booking_links")
    .select("id, quote_links( quote_requests( first_name, last_name ) )")
    .eq("token_hash", hashToken(token))
    .eq("status", "used")
    .maybeSingle<{
      id: string;
      quote_links: { quote_requests: { first_name: string; last_name: string | null } };
    }>();

  if (linkError) {
    console.error("Failed to load booking link for cancel:", linkError);
    return { message: "Something went wrong. Please try again." };
  }
  if (!link) return { message: "This booking link isn't valid." };

  // status = 'scheduled' in the filter: a booking already cancelled or completed isn't touched.
  // starts_at > now: an appointment that has already started can't be cancelled from here.
  const { data: cancelled, error } = await admin
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("booking_link_id", link.id)
    .eq("status", "scheduled")
    .gt("starts_at", new Date().toISOString())
    .select("starts_at")
    .maybeSingle<{ starts_at: string }>();

  if (error) {
    console.error("Failed to cancel booking:", error);
    return { message: "Something went wrong. Please try again." };
  }
  if (!cancelled) {
    return { message: "This appointment can't be cancelled anymore. Text us if you need help." };
  }

  refresh(); // re-renders the page, which now sees status = 'cancelled' and shows the cancelled message

  // The cancel is already saved, so a failed email is only logged, never shown to the customer.
  const { first_name, last_name } = link.quote_links.quote_requests;
  const ownerSent = await notifyOwner({
    keyType: "owner_cancellation",
    customerName: customerFullName(first_name, last_name),
    startsAt: cancelled.starts_at,
  });
  if (!ownerSent) {
    console.error(`Owner cancellation notification failed for booking link ${link.id}; the cancel itself is saved.`);
  }

  return { message: null };
}
