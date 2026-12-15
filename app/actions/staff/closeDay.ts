"use server";
import { refresh } from "next/cache";
import { requireStaff } from "../../lib/dal";
import { isValidDateString } from "../../lib/validation";
import type { CloseDayState } from "../../lib/booking";
import { shopDayFormat, shopTimeToIso, appointmentSlotsByDay} from "../../lib/schedule";

// Closes one or more shop days for time off, all or nothing. close_day (schema.sql §18)
// refuses if any day has active bookings or is already closed.
export async function closeDay(
  _prevState: CloseDayState,
  formData: FormData,
): Promise<CloseDayState> {
  const { supabase } = await requireStaff();
  // One <input name="date"> per selected day, each "YYYY-MM-DD" shop date.
  const entries = formData.getAll("date");

  // The form checks these too, but anything can be posted to an action.
  // getAll returns (string | File)[], so check every entry, not the array itself.
  if (entries.length === 0) {
    return { status: "error", message: "Pick at least one day." };
  }
  const dates: string[] = [];
  for (const entry of entries) {
    if (typeof entry !== "string" || !isValidDateString(entry)) {
      return { status: "error", message: "Pick valid dates." };
    }
    // Weekdays the shop never opens (e.g. Sunday): nothing to take off. Parsed as UTC
    // midnight and read back with getUTCDay, so the server's time zone can't shift the day.
    const weekday = new Date(`${entry}T00:00:00Z`).getUTCDay(); // 0 = Sun … 6 = Sat
    if (appointmentSlotsByDay[weekday].length === 0) {
      return { status: "error", message: "The shop is never open on that day of the week." };
    }
    dates.push(entry);
  }

  const { error } = await supabase.rpc("close_day", { p_dates: dates });

  if (error) {
    // 23514: close_day's bookings check, at least one day has a scheduled or in-progress job.
    if (error.code === "23514") {
      return { status: "error", message: "One or more of these days have bookings. Reschedule or cancel them first." };
    }
    // 23505: closed_days primary key, at least one day is already closed.
    if (error.code === "23505") {
      return { status: "error", message: "One or more of these days are already closed." };
    }
    console.error("Failed to close days:", error);
    return { status: "error", message: "Something went wrong. Please try again." };
  }

  // Re-render so the picker shows the new closed days.
  refresh();
  // "YYYY-MM-DD" sorts correctly as text; Set drops a day sent twice.
  const labels = [...new Set(dates)]
    .sort()
    .map((date) => shopDayFormat.format(new Date(shopTimeToIso(date, 0))));
  return {
    status: "saved",
    message: `Closed ${labels.join(", ")}. No bookings can be scheduled on ${labels.length === 1 ? "that day" : "those days"}.`,
  };
}
