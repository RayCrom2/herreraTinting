import type { BookingStatus } from "@/app/lib/booking";
import { toShopTime, appointmentSlotsByDay } from "@/app/lib/schedule";

// One row of the staff bookings query in page.tsx. Keep it in step with that select:
// a field added there needs adding here (and vice versa), since nothing checks the two match.
// Each embed is a to-one link (the FK lives on the outer table), so PostgREST returns an
// object, not an array. Nullable fields follow schema.sql.
export type StaffBooking = {
  id: string;
  starts_at: string; // timestamptz as ISO text
  ends_at: string;
  status: BookingStatus; // cancelled ones are listed under the calendar, not drawn on it
  booking_links: {
    quote_links: {
      // accepted_quote_id is nullable in the schema; a booked link was always accepted
      // (accept_quote sets it), but the type can't know that, so null is kept honest.
      quotes: {
        film_type: string | null; // null = removal-only job; label with filmLabels
        // One row per window on the quote: install = gets new film, removal = old tint comes off.
        quote_items: { section: string; install: boolean; removal: boolean }[];
        quote_requests: {
          id: string; // for the /staff/quotes/[requestId] link
          first_name: string;
          last_name: string | null; // null for Instagram/phone leads
          email: string | null;
          old_tint_condition: string[] | null;
          comment: string | null;
        };
      } | null;
    };
  };
};

// One booking opened in the details panel: the accepted quote with its prices, for staff.
// Same rules as StaffBooking: keep it in step with loadBookingDetails' select in page.tsx.
export type BookingDetail = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  booking_links: {
    quote_links: {
      quotes: {
        film_type: string | null;
        removal_price_cents: number | null;
        duration_minutes: number | null;
        staff_note: string | null;
        quote_items: {
          section: string;
          install: boolean;
          removal: boolean;
          install_price_cents: number | null;
        }[];
        quote_requests: {
          first_name: string;
          last_name: string | null;
          email: string | null;
          phone: string | null;
          vehicle_year: string;
          vehicle_make: string;
          vehicle_model: string;
          old_tint_condition: string[] | null;
          comment: string | null;
        };
      } | null;
    };
  };
};

// The reschedule form's view of other jobs: shop date "YYYY-MM-DD" -> that day's scheduled
// jobs, earliest first, as minutes after midnight. Built by loadUpcomingSchedule in page.tsx.
export type ScheduledJob = {
  id: string;
  start: number;
  end: number;
  status: BookingStatus;
  name: string;
  filmType: string | null; // null = removal-only, same as quotes.film_type
};
export type ScheduleByDate = Record<string, ScheduledJob[]>;

// One booking placed on the shop's clock: the date it belongs to and its start/end as
// minutes after midnight, the same shape as appointmentSlotsByDay (540 = 9:00 AM).
// The day view positions blocks with startMinutes/endMinutes; booking keeps the nested data.
export type PlacedBooking<T> = {
  booking: T;
  startMinutes: number;
  endMinutes: number;
};

// Generic over T so it works with whatever the select returns; it only needs the two timestamps.
// Returns shop date "YYYY-MM-DD" -> that day's bookings, earliest first.
export function groupByShopDay<T extends { starts_at: string; ends_at: string }>(
  bookings: T[],
  range: { start: string; end: string },
): Map<string, PlacedBooking<T>[]> {
  const byDay = new Map<string, PlacedBooking<T>[]>();

  for (const booking of bookings) {
    const { date, minutes: startMinutes } = toShopTime(booking.starts_at);
    if (date < range.start || date > range.end) continue;
    const endMinutes = toShopTime(booking.ends_at).minutes;
    let day = byDay.get(date);
    if (!day) {
      day = [];
      byDay.set(date, day);
    }
    day.push({ booking, startMinutes, endMinutes });
  }

  // The query is ordered by starts_at, so each day's array is already earliest first.
  return byDay;
}

// Short labels and colours for the month view, where a cell is ~140px wide on desktop.
// Keyed by film_type; null (removal-only) uses "removal". The day view can use the full filmLabels.
export const JOB_STYLES: Record<string, { label: string; bgColor: string }> = {
  "pronano-ceramic": { label: "Ceramic", bgColor: "bg-orange-400" },
  "c2-carbon": { label: "Carbon", bgColor: "bg-blue-400" },
  removal: { label: "Removal", bgColor: "bg-rose-300" },
};

// Falls back to the removal style for null and for any film_type missing from JOB_STYLES.
export const jobStyle = (filmType: string | null | undefined) =>
  JOB_STYLES[filmType ?? "removal"] ?? JOB_STYLES.removal;

// How a booking's status changes its block, on top of the film colour from jobStyle.
// className goes on the block itself; label is for the hover tooltip (title), so the status
// isn't shown by colour alone. Record<BookingStatus, ...> makes TypeScript flag a missing status.
export const STATUS_STYLES: Record<BookingStatus, { label: string; className: string }> = {
  scheduled: { label: "Scheduled", className: "" }, // the normal look
  in_progress: { label: "In progress", className: "ring-2 ring-emerald-400" }, // in the shop now
  completed: { label: "Completed", className: "opacity-50" }, // done, faded
  no_show: { label: "No-show", className: "opacity-50 line-through" }, // never came
  cancelled: { label: "Cancelled", className: "opacity-30 line-through" }, // never drawn on the calendar (see CancelledList); here for completeness
};

// 540 -> "9a", 870 -> "2:30p". Compact so a line fits in a cell.
export function shortTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h >= 12 ? "p" : "a"}`;
}

// "Ray C" from first_name + last initial; last_name is null for Instagram/phone leads.
export function shortName(booking: StaffBooking): string {
  const request = booking.booking_links.quote_links.quotes?.quote_requests;
  if (!request) return "Booking";
  return [request.first_name, request.last_name?.slice(0, 1)]
    .filter(Boolean)
    .join(" ");
}

// What kind of day a calendar cell or column is, for its background:
//   timeOff: the owner closed it (closed_days), past or future
//   closed:  the shop never opens that weekday (no slots, e.g. Sunday)
//   past:    an open day that's already gone
//   open:    a day customers can still book
// First match wins, so a past Sunday is "closed" and past time off stays "timeOff".
export type DayKind = "open" | "past" | "closed" | "timeOff";

export function dayKind(
  date: string, // "YYYY-MM-DD", shop date
  closedDays: Set<string>,
  today: string, // "YYYY-MM-DD", from shopToday()
): DayKind {
  if (closedDays.has(date)) return "timeOff";
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (appointmentSlotsByDay[weekday].length === 0) return "closed";
  if (date < today) return "past";
  return "open";
}

// Past is a faint grey, regular closed days a stronger grey, time off a dark red so it
// stands out from an ordinary Sunday. Solid colours, not /opacity: MonthGrid's cells sit
// on its zinc-800 grid lines, which would show through a see-through background.
// open is "" so each grid keeps its own default (MonthGrid needs bg-background).
export const DAY_SHADES: Record<DayKind, string> = {
  open: "",
  past: "bg-[#111113]",
  closed: "bg-zinc-900",
  timeOff: "bg-[#2a1214]",
};
