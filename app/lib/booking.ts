export type Booking = {
    date: string;
    start: number;
    end: number;
};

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
