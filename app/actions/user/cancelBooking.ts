"use server";
import { refresh } from "next/cache";
import { supabase as admin } from "../../lib/supabase/admin";
import { hashToken, TOKEN } from "../../lib/quoteLinks";

export type CancelState = { message: string | null };

// Public action: anyone can call it, so the booking is found from the token, never from an id
// the page sends. Cancelling only sets status = 'cancelled'; the link stays 'used', so it can't rebook.
export async function cancelBooking(_prevState: CancelState, formData: FormData): Promise<CancelState> {
  const token = String(formData.get("token") ?? "");
  if (!TOKEN.test(token)) return { message: "This booking link isn't valid." };

  const { data: link, error: linkError } = await admin
    .from("booking_links")
    .select("id")
    .eq("token_hash", hashToken(token))
    .eq("status", "used")
    .maybeSingle<{ id: string }>();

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
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Failed to cancel booking:", error);
    return { message: "Something went wrong. Please try again." };
  }
  if (!cancelled) {
    return { message: "This appointment can't be cancelled anymore. Text us if you need help." };
  }

  refresh(); // re-renders the page, which now sees status = 'cancelled' and shows the cancelled message
  return { message: null };
}
