"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../../lib/dal";
import { isValidDateString } from "../../lib/validation";
import type { OpenDayState } from "../../lib/booking";
import { shopDayFormat, shopTimeToIso, shopToday } from "../../lib/schedule";

// Reopens one closed shop day, so customers can book it again.
export async function reopenDay(
  _prevState: OpenDayState,
  formData: FormData,
): Promise<OpenDayState> {
  const { supabase } = await requireStaff();
  const date = formData.get("date"); // "YYYY-MM-DD", shop date

  // The form checks these too, but anything can be posted to an action.
  if (typeof date !== "string" || !isValidDateString(date)) {
    return { status: "error", message: "Pick a valid date." };
  }
  // Past time off stays as a record (the calendar still shows it red).
  if (date < shopToday()) {
    return { status: "error", message: "Past days can't be reopened." };
  }

  // .select() after .delete() returns the deleted rows, so we can tell "reopened"
  // apart from "wasn't closed" (someone else reopened it first).
  const { data: deleted, error } = await supabase
    .from("closed_days")
    .delete()
    .eq("date", date)
    .select("date");

  if (error) {
    console.error("Failed to reopen day:", error);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
  // No match gives an empty array, not null, so check the length.
  if (!deleted || deleted.length === 0) {
    return { status: "error", message: "That day isn't closed." };
  }

  refresh();
  const label = shopDayFormat.format(new Date(shopTimeToIso(date, 0)));
  return { status: "saved", message: `${label} is now available for bookings.` };
}
