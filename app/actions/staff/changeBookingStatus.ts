"use server";
import { refresh } from "next/cache";
import { UUID } from "../../lib/quoteLinks";
import type { BookingStatus } from "../../lib/booking";
import { requireStaff } from "../../lib/dal";
import { addDaysToDateString, shopTimeToIso, shopToday } from "../../lib/schedule";

export type ChangeState = { message: string | null };

// The statuses staff can set here, and the status each one must come from.
const FROM: Partial<Record<BookingStatus, BookingStatus>> = {
  in_progress: "scheduled",
  completed: "in_progress",
  no_show: "scheduled",
};

// Staff only. Bound with the booking id; the new status comes from the form.
export async function changeBookingStatus(
  bookingId: string,
  _prevState: ChangeState,
  formData: FormData,
): Promise<ChangeState> {
  const { supabase } = await requireStaff();
  const newStatus = formData.get("status") as BookingStatus;
  const from = FROM[newStatus]; // undefined for anything not in the table, e.g. "cancelled"

  if (!UUID.test(bookingId)) return { message: "Invalid booking." };
  if (!from) return { message: "That status can't be set here." };

  let query = supabase
    .from("bookings")
    .update({ status: newStatus })
    .eq("id", bookingId)
    .eq("status", from);

  if (newStatus === "in_progress") {
    // Only on the booking's own day, in shop time: midnight today up to (not including)
    // midnight tomorrow, as UTC instants. Early drop-offs that day are fine.
    const today = shopToday();
    query = query
      .gte("starts_at", shopTimeToIso(today, 0))
      .lt("starts_at", shopTimeToIso(addDaysToDateString(today, 1), 0));
  } else if (newStatus === "no_show") {
    // Any time after the drop-off has passed, so staff can catch up on earlier days.
    query = query.lt("starts_at", new Date().toISOString());
  }
  // completed: no time rule. It has to be in_progress already, which could only start on
  // its own day, so staff can mark it complete later if they forgot.

  const { data: updated, error } = await query.select("id").maybeSingle();

  if (error) {
    console.error("Failed to change booking status:", error);
    return { message: "Something went wrong. Please try again." };
  }
  if (!updated) {
    // Wrong current status, in_progress on another day, or no-show before the drop-off time.
    return { message: "This booking can't be changed to that status right now." };
  }

  refresh();
  return { message: null };
}