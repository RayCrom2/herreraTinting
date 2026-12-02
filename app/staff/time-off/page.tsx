import { Suspense } from "react";
import { requireStaff } from "../../lib/dal";
import { ACTIVE_BOOKING_STATUSES } from "../../lib/booking";
import {
  shopDayFormat,
  shopTimeToIso,
  shopToday,
  toShopTime,
} from "../../lib/schedule";
import TimeOffPicker from "./TimeOffPicker";
import ReopenDayButton from "./ReopenDayButton";

// Static shell renders instantly; the session and database reads stream in behind <Suspense>.
export default function TimeOffPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold">Time Off</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Pick one or more days to close. Customers can&apos;t book a closed day.
        Days that already have bookings can&apos;t be closed until those jobs are
        moved or cancelled.
      </p>
      <Suspense fallback={<p className="mt-6 text-zinc-400">Loading...</p>}>
        <TimeOff />
      </Suspense>
    </div>
  );
}

async function TimeOff() {
  const { supabase } = await requireStaff();
  const today = shopToday(); // after requireStaff, so reading the clock happens per request

  // Both lists only matter from today on; load them side by side.
  const [closedResult, bookingsResult] = await Promise.all([
    supabase
      .from("closed_days")
      .select("date")
      .gte("date", today)
      .order("date")
      .overrideTypes<{ date: string }[], { merge: false }>(),
    supabase
      .from("bookings")
      .select("starts_at")
      .in("status", ACTIVE_BOOKING_STATUSES) // same statuses close_day checks
      .gt("ends_at", new Date().toISOString())
      .overrideTypes<{ starts_at: string }[], { merge: false }>(),
  ]);

  if (closedResult.error)
    throw new Error(`Failed to load closed days: ${closedResult.error.message}`);
  if (bookingsResult.error)
    throw new Error(`Failed to load bookings: ${bookingsResult.error.message}`);

  const closedDays = (closedResult.data ?? []).map((row) => row.date);
  // Shop days with at least one active job. A Set first, since a day can hold several jobs.
  const bookedDays = [
    ...new Set(
      (bookingsResult.data ?? []).map((row) => toShopTime(row.starts_at).date),
    ),
  ];

  return (
    <>
      <TimeOffPicker
        today={today}
        closedDays={closedDays}
        bookedDays={bookedDays}
      />

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Upcoming closed days
        </h2>
        {closedDays.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-400">None.</p>
        ) : (
          <ul className="mt-2 divide-y divide-zinc-800 text-sm">
            {closedDays.map((date) => {
              const label = shopDayFormat.format(
                new Date(shopTimeToIso(date, 0)),
              );
              return (
                <li
                  key={date}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  <span>{label}</span>
                  <ReopenDayButton date={date} label={label} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
