import Link from "next/link";
import {
  filmLabels,
  formatMinutes,
  formatMoney,
  formatPhone,
  formatProperNoun,
  sectionLabels,
  sortBySection,
  quoteTotalCents,
} from "@/app/lib/quote";
import {
  shopDayFormat,
  shopTimeFormat,
  shopToday, // for canStart and canCancel
  toShopTime,
} from "@/app/lib/schedule";
import type { BookingDetail, ScheduleByDate } from "./calendar";
import DisplayTintCondition from "../components/DisplayTintCondition";
import RescheduleBooking from "./RescheduleBooking";
import ChangeStatus from "./ChangeStatus";
import StaffCancelBooking from "./StaffCancelBooking";

const heading = "text-xs font-semibold uppercase tracking-wide text-zinc-500";

// Server component: the panel is open while ?booking= is in the URL, so closing it is just a
// link back to the same view without it. scroll={false} keeps the calendar where it was.
export default function BookingDetails({
  booking,
  closeHref,
  schedule,
  closedDays,
}: {
  booking: BookingDetail;
  closeHref: string;
  schedule: ScheduleByDate; // upcoming jobs, for the reschedule form
  closedDays: string[];
}) {
  const quote = booking.booking_links.quote_links.quotes;
  const request = quote?.quote_requests;

  const fullName = [request?.first_name, request?.last_name]
    .filter(Boolean)
    .join(" ");
  const items = sortBySection(quote?.quote_items ?? []);
  const installItems = items.filter((item) => item.install);
  const removal = items.some((item) => item.removal);
  const removalSections = items.filter((i) => i.removal).map((i) => i.section);
  const total_price_cents = quote ? quoteTotalCents(quote) : null;
  const label = quote?.film_type
    ? `${filmLabels[quote.film_type] ?? quote.film_type}${removal ? " + removal" : ""}`
    : "Tint removal";
  const currentStatus = booking.status;
  // Same rules as changeBookingStatus, so buttons that would be refused aren't shown:
  // in-progress only on the booking's own day (shop time); no-show once drop-off has passed.
  // const isToday = toShopTime(booking.starts_at).date === shopToday();
  const hasStarted = new Date(booking.starts_at) <= new Date();
  // const canStart = currentStatus === "scheduled" && isToday;
  const canNoShow = currentStatus === "scheduled" && hasStarted;
  // const canComplete = currentStatus === "in_progress"; // any day, to catch up
  const canCancel =
    booking.status === "scheduled" &&
    toShopTime(booking.starts_at).date >= shopToday();

  const start = new Date(booking.starts_at);
  const end = new Date(booking.ends_at);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-details-title"
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
    >
      {/* The dimmed backdrop is itself the close link, so clicking outside the panel closes it. */}
      <Link
        href={closeHref}
        scroll={false}
        aria-label="Close booking details"
        className="absolute inset-0 bg-black/70"
      />

      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-100 md:rounded-2xl">
        <div className="flex items-start gap-3">
          <div className="min-w-0">
            <h2 id="booking-details-title" className="text-2xl font-bold">
              {fullName || "Booking"}
            </h2>
            <p className="mt-1 text-sm text-zinc-300">
              {shopDayFormat.format(start)} · {shopTimeFormat.format(start)}–
              {shopTimeFormat.format(end)}
            </p>
            {currentStatus === "cancelled" && (
              <p
                role="status"
                className="mt-1 text-sm font-semibold text-red-400"
              >
                This booking is cancelled.
              </p>
            )}
          </div>
          <Link
            href={closeHref}
            scroll={false}
            aria-label="Close booking details"
            className="ml-auto rounded-full px-2 text-2xl leading-none text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            ×
          </Link>
        </div>

        {!quote || !request ? (
          <p className="mt-4 text-zinc-400">
            This booking has no accepted quote.
          </p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <p className={heading}>Vehicle</p>
                <p>
                  {request.vehicle_year}{" "}
                  {formatProperNoun(request.vehicle_make)}{" "}
                  {formatProperNoun(request.vehicle_model)}
                </p>
              </div>
              <div>
                <p className={heading}>Email</p>
                {request.email ? (
                  <a
                    href={`mailto:${request.email}`}
                    className="break-all text-red-400 hover:underline"
                  >
                    {request.email}
                  </a>
                ) : (
                  <p className="text-zinc-500">—</p>
                )}
              </div>
              <div>
                <p className={heading}>Phone</p>
                {request.phone ? (
                  <a
                    href={`tel:${request.phone}`}
                    className="text-red-400 hover:underline"
                  >
                    {formatPhone(request.phone)}
                  </a>
                ) : (
                  <p className="text-zinc-500">—</p>
                )}
              </div>
              <div>
                <p className={heading}>Job</p>
                <p className="font-semibold">{label}</p>
              </div>
              {removal && request.old_tint_condition && (
                <div>
                  <p className={heading}>Old tint</p>
                  <DisplayTintCondition
                    currentCondition={request.old_tint_condition}
                  />
                </div>
              )}
            </div>

            <ul className="mt-5 space-y-1 border-t border-zinc-800 pt-3 text-sm">
              {installItems.map((item) => (
                <li key={item.section} className="flex justify-between gap-4">
                  <span>{sectionLabels[item.section] ?? item.section}</span>
                  <span className="tabular-nums">
                    {formatMoney(item.install_price_cents ?? 0)}
                  </span>
                </li>
              ))}
              {removal && (
                <li className="min-w-0 flex-1 flex justify-between relative text-sm">
                  <div>
                    <p className={`text-rose-300`}>Removal</p>
                    <p className="text-zinc-400">
                      {removalSections
                        .map((section) => sectionLabels[section] ?? section)
                        .join(", ")}
                    </p>
                  </div>

                  <span className="tabular-nums my-auto">
                    {quote.removal_price_cents !== null
                      ? formatMoney(quote.removal_price_cents)
                      : "—"}
                  </span>
                </li>
              )}
            </ul>

            <div className="mt-3 space-y-1 border-t border-zinc-800 pt-3">
              <p className="flex justify-between gap-4 font-bold">
                <span>Total</span>
                <span className="tabular-nums">
                  {total_price_cents !== null
                    ? formatMoney(total_price_cents)
                    : "—"}
                </span>
              </p>

              {quote.duration_minutes !== null && (
                <p className="flex justify-between gap-4 text-sm text-zinc-400 my-1">
                  <span>Time</span>
                  <span>{formatMinutes(quote.duration_minutes)}</span>
                </p>
              )}
            </div>

            {request.comment && (
              <div className="mt-5">
                <p className={heading}>Customer note</p>
                <p className="mt-1 whitespace-pre-line wrap-break-word italic text-zinc-300">
                  {request.comment}
                </p>
              </div>
            )}
            {quote.staff_note && (
              <div className="mt-4">
                {/* Shown to the customer on their quote page and in the quote email. */}
                <p className={heading}>Note to customer</p>
                <p className="mt-1 whitespace-pre-line wrap-break-word text-zinc-300">
                  {quote.staff_note}
                </p>
              </div>
            )}
            {/* In-progress and completed buttons hidden for now; restore canStart here too. */}
            {canNoShow /* || canStart */ && (
              // One equal column per button shown, so a lone button still fills the row.
              <div className="grid grid-flow-col auto-cols-fr gap-2">
                {canNoShow && (
                  <ChangeStatus
                    bookingId={booking.id}
                    newStatus="no_show"
                    label="Mark as No-Show"
                    className="w-full rounded-full border border-orange-500 text-orange-500"
                  />
                )}
                {/* {canStart && (
                  <ChangeStatus
                    bookingId={booking.id}
                    newStatus="in_progress"
                    label="Mark as In-Progress"
                    className="w-full rounded-full border border-yellow-300 text-yellow-300"
                  />
                )} */}
              </div>
            )}
            {/* {canComplete && (
              <ChangeStatus
                bookingId={booking.id}
                newStatus="completed"
                label="Mark as Complete"
                className="w-full rounded-full border border-green-300 text-green-300"
              />
            )} */}
            <div className="grid gap-y-2">
              <RescheduleBooking
                bookingId={booking.id}
                startsAt={booking.starts_at}
                endsAt={booking.ends_at}
                schedule={schedule}
                closedDays={closedDays}
              />
              {canCancel && <StaffCancelBooking bookingId={booking.id} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
