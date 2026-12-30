import { Suspense } from "react";
import { requireStaff } from "../../lib/dal";
import { shopToday, addDaysToDateString, toShopTime } from "../../lib/schedule";
import { isValidDateString, isValidYearAndMonth } from "@/app/lib/validation";
import {
  groupByShopDay,
  type BookingDetail,
  type ScheduleByDate,
  type StaffBooking,
} from "./calendar";
import BookingDetails from "./BookingDetails";
import { viewHref } from "./CalendarHeader";
import CancelledList from "./CancelledList";
import MonthGrid from "./MonthGrid";
import TimeGrid from "./TimeGrid";
import { UUID } from "@/app/lib/quoteLinks";
import {
  ACTIVE_BOOKING_STATUSES,
  CALENDAR_STATUSES,
  type BookingStatus,
} from "@/app/lib/booking";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
type CalendarView = (
  | { view: "month"; month: string } // "YYYY-MM"
  | { view: "week"; date: string } // "YYYY-MM-DD" (starts at corrseponding sunday)
  | { view: "day"; date: string } // "YYYY-MM-DD"
) & { bookingId: string | null }; // booking whose details are open over the calendar, if any

// Static shell renders instantly; anything reading the session, the URL or the database
// streams in behind <Suspense>. searchParams is passed down still unopened: awaiting it
// here would make the whole page dynamic.
export default function BookingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <p className="mx-auto mt-4 max-w-7xl text-zinc-400 md:px-4">
          Loading bookings...
        </p>
      }
    >
      <BookingsCalendar searchParams={searchParams} />
    </Suspense>
  );
}

// A query value is a string[] when the key repeats (?date=a&date=b); treat that as missing.
function single(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

// Turns the raw query into a CalendarView. Anything missing or invalid falls back:
//   ?view=day&date=2026-11-24  -> { view: "day", date: "2026-11-24" }
//   ?view=week&date=2026-11-24 -> { view: "week", date: "2026-11-24" } (visibleDateRange snaps to Sunday)
//   ?month=2026-11             -> { view: "month", month: "2026-11" }
//   day/week with a bad date   -> that view for today at the shop
//   anything else              -> the current month at the shop
// Any view can add &booking=<uuid> to open that booking's details; a bad id opens nothing.
function parseView(params: Awaited<SearchParams>): CalendarView {
  const view = single(params.view);
  const today = shopToday();
  const booking = single(params.booking);
  const bookingId = booking && UUID.test(booking) ? booking : null;

  if (view === "day" || view === "week") {
    const date = single(params.date);
    return {
      view,
      date: date && isValidDateString(date) ? date : today,
      bookingId,
    };
  }

  const month = single(params.month);
  return {
    view: "month",
    month: month && isValidYearAndMonth(month) ? month : today.slice(0, 7),
    bookingId,
  };
}

// The URL of the view being shown, without ?booking=. Closing the details panel links here.
function currentViewHref(cal: CalendarView): string {
  if (cal.view === "month") return viewHref("Month", `${cal.month}-01`);
  return viewHref(cal.view === "day" ? "Day" : "Week", cal.date);
}

// One booking with its accepted quote's prices, for the details panel. Looked up by id rather
// than picked from the calendar's rows, so it opens even if it's outside the visible range.
async function loadBookingDetails(
  supabase: Awaited<ReturnType<typeof requireStaff>>["supabase"],
  bookingId: string,
): Promise<BookingDetail | null> {
  const { data, error } = await supabase
    .from("bookings")
    .select(
      `id, starts_at, ends_at, status, booking_links (
      quote_links ( quotes (
        film_type, removal_price_cents, duration_minutes, staff_note,
        quote_items ( section, install, removal, install_price_cents ),
        quote_requests ( first_name, last_name, email, phone, vehicle_year, vehicle_make, vehicle_model, old_tint_condition, comment ))))`,
    )
    .eq("id", bookingId)
    .maybeSingle();

  if (error) throw new Error(`Failed to load booking: ${error.message}`);
  // Same as the calendar query: the embeds are to-one, so BookingDetail is the real shape.
  return data as unknown as BookingDetail | null;
}

// Every scheduled job that hasn't finished yet, grouped by shop day, so the reschedule form can
// show what's already on the day being picked. Only loaded while a booking's details are open.
async function loadUpcomingSchedule(
  supabase: Awaited<ReturnType<typeof requireStaff>>["supabase"],
): Promise<ScheduleByDate> {
  const { data, error } = await supabase
    .from("bookings")
    .select(
      `id, starts_at, ends_at, status, booking_links ( quote_links ( quotes (
        film_type, quote_requests ( first_name, last_name ))))`,
    )
    // Only jobs that hold time: a completed or no-show job doesn't block a reschedule.
    .in("status", ACTIVE_BOOKING_STATUSES)
    .gt("ends_at", new Date().toISOString())
    .order("starts_at");

  if (error) throw new Error(`Failed to load schedule: ${error.message}`);

  // Same to-one embeds as the calendar query, so this is the real shape.
  const rows = data as unknown as {
    id: string;
    starts_at: string;
    ends_at: string;
    status: BookingStatus;
    booking_links: {
      quote_links: {
        quotes: {
          film_type: string | null;
          quote_requests: { first_name: string; last_name: string | null };
        } | null;
      };
    };
  }[];

  const byDate: ScheduleByDate = {};
  for (const row of rows) {
    const { date, minutes: start } = toShopTime(row.starts_at);
    const quote = row.booking_links.quote_links.quotes;
    const request = quote?.quote_requests;
    byDate[date] ??= [];
    byDate[date].push({
      id: row.id,
      start,
      end: toShopTime(row.ends_at).minutes,
      status: row.status,
      name:
        [request?.first_name, request?.last_name].filter(Boolean).join(" ") ||
        "Booking",
      filmType: quote?.film_type ?? null,
    });
  }
  return byDate;
}

// Closed days from today on, so the reschedule form can block them. Only loaded while a booking's details are open.
async function loadUpcomingClosedDays(
  supabase: Awaited<ReturnType<typeof requireStaff>>["supabase"],
): Promise<string[]> {
  const { data, error } = await supabase
    .from("closed_days")
    .select(`date`)
    .gte("date", shopToday())
    .overrideTypes<{ date: string }[], { merge: false }>();

  if (error) throw new Error(`Failed to load closed days: ${error.message}`);
  return (data ?? []).map((row) => row.date);
}

function visibleDateRange(cal: CalendarView): { start: string; end: string } {
  if (cal.view === "day" || cal.view === "week") {
    const day = cal.date;
    const dayOfWeek = new Date(`${day}T00:00:00Z`).getUTCDay();
    if (cal.view === "day") return { start: day, end: day };
    return {
      start: addDaysToDateString(day, -dayOfWeek),
      end: addDaysToDateString(day, 6 - dayOfWeek),
    };
  }
  // Month: the Sunday on or before the 1st through the Saturday on or after the last day.
  const first = `${cal.month}-01`;
  const firstWeekday = new Date(`${first}T00:00:00Z`).getUTCDay();

  // Day 0 of next month rolls back to the last day of this month (handles 28–31 and leap years).
  const last = new Date(`${first}T00:00:00Z`);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);

  return {
    start: addDaysToDateString(first, -firstWeekday),
    end: addDaysToDateString(
      last.toISOString().slice(0, 10),
      6 - last.getUTCDay(),
    ),
  };
}

// Every date from start to end, inclusive. ISO "YYYY-MM-DD" strings sort like dates, so <= works.
function buildDays(range: { start: string; end: string }): string[] {
  const days: string[] = [];
  for (
    let day = range.start;
    day <= range.end;
    day = addDaysToDateString(day, 1)
  ) {
    days.push(day);
  }
  return days;
}

async function BookingsCalendar({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { supabase } = await requireStaff();
  const cal = parseView(await searchParams);
  const range = visibleDateRange(cal);

  // The range is in shop days, but starts_at is a UTC instant, and Pacific is UTC-8 or UTC-7.
  // Pad one day on each side so no booking near midnight is missed; rangeEnd is exclusive
  // (the day after range.end, plus the pad). Step 2's grouping by toShopTime() drops the extras.
  const rangeStart = `${addDaysToDateString(range.start, -1)}T00:00:00Z`;
  const rangeEnd = `${addDaysToDateString(range.end, 2)}T00:00:00Z`;

  const [bookingsResult, closedResult] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        `id, starts_at, ends_at, status, booking_links  (
      quote_links ( quotes(film_type, removal_price_cents, duration_minutes, quote_items(section, install, removal), quote_requests(id, first_name, last_name, email, old_tint_condition, comment))))`,
      )
      // Every status: cancelled ones go in the list under the calendar, the rest on the grid.
      .gte("starts_at", rangeStart)
      .lt("starts_at", rangeEnd)
      .order("starts_at"),
    supabase
      .from("closed_days")
      .select("date")
      .gte("date", range.start)
      .lte("date", range.end)
      .overrideTypes<{ date: string }[], { merge: false }>(),
  ]);

  const bookings = bookingsResult.data;
  const error = bookingsResult.error;
  if (error) throw new Error(`Failed to load bookings: ${error.message}`);
  if (closedResult.error)
    throw new Error(
      `Failed to load closed days: ${closedResult.error.message}`,
    );

  const closedDays = new Set((closedResult.data ?? []).map((row) => row.date));

  // The client has no generated schema types, so it guesses every embed is an array.
  // These are all to-one links, which PostgREST returns as objects: StaffBooking is the real shape.
  const rows = bookings as unknown as StaffBooking[];
  const byDay = groupByShopDay(
    rows.filter((row) => CALENDAR_STATUSES.includes(row.status)),
    range,
  );
  // Grouped too, only to drop the padding days outside the range; then flattened back to a list.
  const cancelled = [
    ...groupByShopDay(
      rows.filter((row) => row.status === "cancelled"),
      range,
    ).values(),
  ].flatMap((day) => day.map((placed) => placed.booking));
  // All three only matter while a booking's details are open; load them side by side.
  const [details, schedule, upcomingClosed] = cal.bookingId
    ? await Promise.all([
        loadBookingDetails(supabase, cal.bookingId),
        loadUpcomingSchedule(supabase),
        loadUpcomingClosedDays(supabase),
      ])
    : [null, {}, []];

  return (
    <>
      {cal.view === "day" || cal.view === "week" ? (
        <TimeGrid
          days={buildDays(range)}
          byDay={byDay}
          date={cal.date}
          closedDays={closedDays}
        />
      ) : (
        <MonthGrid
          month={cal.month}
          range={range}
          byDay={byDay}
          closedDays={closedDays}
        />
      )}
      <CancelledList
        bookings={cancelled}
        viewUrl={currentViewHref(cal)}
        className={cal.view === "day" ? "max-w-5xl" : "max-w-7xl"}
      />
      {details && (
        <BookingDetails
          booking={details}
          closeHref={currentViewHref(cal)}
          schedule={schedule}
          closedDays={upcomingClosed}
        />
      )}
    </>
  );
}
