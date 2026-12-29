export type Booking = {
    date: string;
    start: number;
    end: number;
};

// Matches the bookings.status check in supabase/schema.sql.
export type BookingStatus =
  | "scheduled"
  | "in_progress"
  | "cancelled"
  | "completed"
  | "no_show";

// Statuses that hold a time slot: they block other bookings and the reschedule overlap check.
// Keep in sync with the exclude constraint and book_appointment in supabase/schema.sql.
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ["scheduled", "in_progress"];

// Statuses drawn on the staff calendar, so past jobs stay visible. Cancelled bookings are in
// the list under it instead (CancelledList).
export const CALENDAR_STATUSES: BookingStatus[] = ["scheduled", "in_progress", "no_show", "completed"];
export type BookingsByDate = Record<string, { start: number; end: number }[]>;

const timeBetweenAppointments = 15; //in minutes

export function conflictsWithBooking(
  b1: { start: number; end: number },
  b2: { start: number; end: number },
):boolean {
  return b1.start < b2.end + timeBetweenAppointments && b2.start < b1.end + timeBetweenAppointments;
}

export const shortBookingTime = 90;

// Result of the staff rescheduleBooking action. Lives here, not in the action file:
// a "use server" file may only export async functions.
export type RescheduleState = {
  status: "idle" | "saved" | "error";
  message: string;
};

export const initialRescheduleState: RescheduleState = {
  status: "idle",
  message: "",
};

export type CloseDayState = RescheduleState;
export const initialCloseDayState: CloseDayState = initialRescheduleState;
export type OpenDayState = RescheduleState;
export const initialOpenDayState: OpenDayState = initialRescheduleState;
