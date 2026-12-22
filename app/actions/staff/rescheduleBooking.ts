"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../../lib/dal";
import type { RescheduleState } from "../../lib/booking";
import { UUID } from "../../lib/quoteLinks";
import { isValidDateString } from "../../lib/validation";
import {
  SHOP_CLOSE as LATEST,
  SHOP_OPEN as EARLIEST,
  shopTimeToIso, 
  appointmentSlotsByDay, 
  shopToday,
} from "../../lib/schedule";
import {  } from "../../lib/schedule";

// Moves a booking to a new shop date and start time, keeping its length. A scheduled,
// cancelled or no-show booking can be moved; it comes out 'scheduled' with its reminder and
// review emails reset. Bound with the booking id in RescheduleBooking.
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
  if (newDate < shopToday()) {
    return { status: "error", message: "Pick a day from today on." };
  }
  const weekday = new Date(`${newDate}T00:00:00Z`).getUTCDay();
  if (appointmentSlotsByDay[weekday].length === 0) {
    return { status: "error", message: "The shop is closed on that day of the week." };
  }
  if (!Number.isInteger(newMinutes) || newMinutes < EARLIEST) {
    return { status: "error", message: "Pick a start time from 8:00 AM." };
  }

  // Owner time off (closed_days). The picker blocks these too, but anything can be posted.
  // close_day won't close a day with bookings, so moving a job onto one must be refused as well.
  const { data: closedDay, error: closedError } = await supabase
    .from("closed_days")
    .select("date")
    .eq("date", newDate)
    .maybeSingle();

  if (closedError) {
    console.error("Failed to check closed days:", closedError);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  if (closedDay) {
    return { status: "error", message: "The shop is closed that day." };
  }

  // The job keeps its length, so read the current times first.
  const { data: booking, error: loadError } = await supabase
    .from("bookings")
    .select("starts_at, ends_at")
    .eq("id", bookingId)
    .in("status", ["scheduled", "cancelled", "no_show"])
    .maybeSingle<{ starts_at: string; ends_at: string }>();

  if (loadError) {
    console.error("Failed to load booking for reschedule:", loadError);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  if (!booking) {
    return { status: "error", message: "Booking not found or can't be rescheduled." };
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

  // Same statuses again here: if the job was started or completed since the read, nothing
  // changes. The exclude constraint checks the new time, since the row comes out 'scheduled'.
  const { data: updated, error } = await supabase
    .from("bookings")
    .update({ 
      starts_at: startsAt, 
      ends_at: endsAt, 
      status: "scheduled",
      reminder_day_before_sent_at: null,
      reminder_hour_before_sent_at: null,
      review_request_sent_at: null})
    .eq("id", bookingId)
    .in("status", ["scheduled", "cancelled", "no_show"])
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
    return { status: "error", message: "Booking not found or can't be rescheduled." };
  }

  // Re-render the calendar and the open details panel with the new time.
  refresh();
  return { status: "saved", message: "Booking moved." };
}
