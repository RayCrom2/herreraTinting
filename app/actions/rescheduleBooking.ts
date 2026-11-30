"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../lib/dal";
import type { RescheduleState } from "../lib/booking";
import { UUID } from "../lib/quoteLinks";
import { isValidDateString } from "../lib/validation";
import {
  SHOP_CLOSE as LATEST,
  SHOP_OPEN as EARLIEST,
  shopTimeToIso,
} from "../lib/schedule";

// Moves a booking to a new shop date and start time, keeping its length. Status stays
// 'scheduled'; only starts_at and ends_at change. Bound with the booking id in RescheduleBooking.
export async function rescheduleBooking(
  bookingId: string,
  _prevState: RescheduleState,
  formData: FormData,
): Promise<RescheduleState> {
  const { supabase } = await requireStaff();
  const newDate = formData.get("date"); // "YYYY-MM-DD", shop date
  const newMinutes = Number(formData.get("minutes")); // minutes after midnight, shop time

  // The form checks these too, but anything can be posted to an action.
  if (!UUID.test(bookingId)) {
    return { status: "error", message: "Invalid booking." };
  }
  if (typeof newDate !== "string" || !isValidDateString(newDate)) {
    return { status: "error", message: "Pick a valid date." };
  }
  if (!Number.isInteger(newMinutes) || newMinutes < EARLIEST) {
    return { status: "error", message: "Pick a start time from 8:00 AM." };
  }

  // The job keeps its length, so read the current times first.
  const { data: booking, error: loadError } = await supabase
    .from("bookings")
    .select("starts_at, ends_at")
    .eq("id", bookingId)
    .eq("status", "scheduled")
    .maybeSingle<{ starts_at: string; ends_at: string }>();

  if (loadError) {
    console.error("Failed to load booking for reschedule:", loadError);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  if (!booking) {
    return { status: "error", message: "Booking not found or no longer scheduled." };
  }

  const durationMinutes =
    (Date.parse(booking.ends_at) - Date.parse(booking.starts_at)) / 60000;
  if (newMinutes + durationMinutes > LATEST) {
    return { status: "error", message: "The job has to finish by 7:00 PM." };
  }

  // Start and end are each converted from shop time, so a job is never off by an hour
  // on a daylight-saving day.
  const startsAt = shopTimeToIso(newDate, newMinutes);
  const endsAt = shopTimeToIso(newDate, newMinutes + durationMinutes);

  // status = 'scheduled' again here: if it was cancelled since the read, nothing changes.
  const { data: updated, error } = await supabase
    .from("bookings")
    .update({ starts_at: startsAt, ends_at: endsAt })
    .eq("id", bookingId)
    .eq("status", "scheduled")
    .select("id")
    .maybeSingle();

  if (error) {
    // 23P01: the bookings exclude constraint, another scheduled job overlaps this time.
    if (error.code === "23P01") {
      return { status: "error", message: "That time overlaps another booking." };
    }
    console.error("Failed to reschedule booking:", error);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  if (!updated) {
    return { status: "error", message: "Booking not found or no longer scheduled." };
  }

  // Re-render the calendar and the open details panel with the new time.
  refresh();
  return { status: "saved", message: "Booking moved." };
}
