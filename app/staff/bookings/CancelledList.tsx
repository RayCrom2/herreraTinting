import Link from "next/link";
import { shopDayFormat, shopTimeFormat } from "@/app/lib/schedule";
import { jobStyle, shortName, type StaffBooking } from "./calendar";
import { bookingHref } from "./CalendarHeader";

// Cancelled bookings for the dates on screen, under the calendar. Kept off the grid itself:
// a cancelled booking's slot can be booked again, and the two blocks would cover each other.
// Each row opens the booking's details, where it can be rescheduled.
// Native <details>: opening and closing needs no JavaScript.
export default function CancelledList({
  bookings,
  viewUrl,
  className,
}: {
  bookings: StaffBooking[]; // cancelled only, earliest first
  viewUrl: string; // the view being shown, so the details panel opens over it
  className: string; // the calendar's max width, so their edges line up
}) {
  return (
    <div className={`mx-auto mt-6 md:px-4 ${className}`}>
      <details className="group">
        <summary className="flex cursor-pointer list-none justify-center rounded border border-zinc-700 px-3 py-2 text-sm md:inline-flex md:py-1 hover:bg-zinc-800 [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Show cancelled</span>
          <span className="hidden group-open:inline">Hide cancelled</span>
          <span className="ml-1 text-zinc-400">({bookings.length})</span>
        </summary>

        {bookings.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-400">
            No cancelled bookings in these dates.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-800 border-y border-zinc-800">
            {bookings.map((booking) => {
              const quote = booking.booking_links.quote_links.quotes;
              const job = jobStyle(quote?.film_type);
              // Removal-only jobs are already labelled "Removal".
              const withRemoval =
                quote?.film_type &&
                quote.quote_items.some((item) => item.removal);
              const start = new Date(booking.starts_at);
              return (
                <li key={booking.id}>
                  <Link
                    href={bookingHref(viewUrl, booking.id)}
                    scroll={false}
                    className="flex flex-col gap-x-4 gap-y-0.5 px-2 py-2.5 text-sm hover:bg-zinc-800 sm:flex-row sm:items-center"
                  >
                    <span className="shrink-0 text-zinc-400 sm:w-64">
                      {shopDayFormat.format(start)} ·{" "}
                      {shopTimeFormat.format(start)}
                    </span>
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`size-2 shrink-0 rounded-full ${job.bgColor}`}
                      />
                      <span className="truncate">
                        {shortName(booking)} · {job.label}
                        {withRemoval && " + removal"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </details>
    </div>
  );
}
