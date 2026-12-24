"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../../lib/dal";
import { UUID } from "../../lib/quoteLinks";
import { shopTimeToIso, shopToday } from "../../lib/schedule";
import { customerFullName, notifyOwner, sendEmail } from "../email";

export type StaffCancelState = { message: string | null };

// The cancelled booking as the update returns it: its time, and who to email about it.
type CancelledBooking = {
  starts_at: string;
  booking_links: {
    quote_links: {
      quote_requests: {
        first_name: string;
        last_name: string | null;
        email: string | null;
        confirmed_at: string | null; // null until the customer verifies their email
      };
    };
  };
};

// Staff only, bound with the booking id. The customer's own cancel is user/cancelBooking,
// which finds the booking from their link's token instead.
export async function staffCancelBooking(
  bookingId: string,
  _prevState: StaffCancelState,
  _formData: FormData,
): Promise<StaffCancelState> {
  const { supabase } = await requireStaff();
  if (!UUID.test(bookingId)) return { message: "Invalid booking." };

  // The rules are filters on the update itself, so the booking can't change between a check
  // and the write. From midnight today, shop time: unlike customers, staff can still cancel
  // one from earlier today.
  const { data: cancelled, error } = await supabase
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", bookingId)
    .eq("status", "scheduled")
    .gte("starts_at", shopTimeToIso(shopToday(), 0))
    .select("starts_at, booking_links( quote_links( quote_requests( first_name, last_name, email, confirmed_at ) ) )")
    .maybeSingle<CancelledBooking>();

  if (error) {
    console.error("Failed to cancel booking as staff:", error);
    return { message: "Something went wrong. Please try again." };
  }
  if (!cancelled) {
    // No such booking, not 'scheduled' anymore, or from before today.
    return { message: "This booking can't be cancelled." };
  }

  refresh(); // re-renders the calendar, which leaves out cancelled bookings

  // The cancel is already saved, so a failed email is only logged. The owner hears about every
  // staff cancel; the customer only if their email is verified.
  const { first_name, last_name, email, confirmed_at } =
    cancelled.booking_links.quote_links.quote_requests;
  const startsAt = cancelled.starts_at;

  const [ownerSent, customerSent] = await Promise.all([
    notifyOwner({
      keyType: "owner_staff_cancellation",
      customerName: customerFullName(first_name, last_name),
      startsAt,
    }),
    email && confirmed_at
      ? sendEmail({
          recipient: email,
          recipientName: first_name,
          keyType: "staff_cancelled_booking",
          startsAt,
        })
      : null, // nobody to email, which isn't a failure
  ]);
  if (!ownerSent) {
    console.error(`Owner email failed for staff-cancelled booking ${bookingId}; the cancel itself is saved.`);
  }
  if (customerSent === false) {
    console.error(`Customer email failed for staff-cancelled booking ${bookingId}; the cancel itself is saved.`);
  }

  return { message: null };
}
