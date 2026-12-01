"use client";

import { useActionState, useState, type CSSProperties } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { rescheduleBooking } from "@/app/actions/rescheduleBooking";
import { formatPhone } from "@/app/lib/quote";
import {
  minutesTo12HourTime,
  SHOP_CLOSE,
  SHOP_OPEN,
  shopDayFormat,
  shopTimeFormat,
  shopToday,
  toDateString,
  toShopTime,
} from "@/app/lib/schedule";
import {
  conflictsWithBooking,
  initialRescheduleState,
} from "@/app/lib/booking";
import { jobStyle, type ScheduleByDate } from "./calendar";
import ConfirmButton from "@/app/components/ConfirmButton";

const heading = "text-xs font-semibold uppercase tracking-wide text-zinc-500";

// Same theme as the customer's DatePicker in app/book/[token].
const calendarTheme = {
  "--rdp-accent-color": "#f87171",
  "--rdp-accent-background-color": "#3f1d1d",
  "--rdp-today-color": "#f87171",
  "--rdp-disabled-opacity": "0.3",
} as CSSProperties;

// Staff can pick any time within operating hours (8 AM–7 PM), not just the customer
// slots. 15-minute steps.
const EARLIEST = SHOP_OPEN;
const LATEST = SHOP_CLOSE;

// 540 -> "09:00", the format <input type="time"> reads and writes.
function toTimeValue(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}
// "09:00" -> 540; "" (cleared input) -> null.
function fromTimeValue(value: string): number | null {
  if (!value) return null;
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

export default function RescheduleBooking({
  bookingId,
  startsAt,
  endsAt,
  customer,
  schedule,
}: {
  bookingId: string;
  startsAt: string; // timestamptz as ISO text
  endsAt: string;
  customer: {
    first_name: string;
    last_name: string | null;
    phone: string | null;
  };
  schedule: ScheduleByDate; // upcoming scheduled jobs by shop date, this one included
}) {
  const current = toShopTime(startsAt); // { date: "YYYY-MM-DD", minutes } in shop time
  const durationMinutes = (Date.parse(endsAt) - Date.parse(startsAt)) / 60000;

  // DayPicker works in local Dates, so build local midnight from the shop date's parts.
  const [y, mo, d] = current.date.split("-").map(Number);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [selected, setSelected] = useState<Date | undefined>(
    new Date(y, mo - 1, d),
  );
  const [startMinutes, setStartMinutes] = useState<number | null>(
    current.minutes,
  );
  const [state, formAction, isPending] = useActionState(
    rescheduleBooking.bind(null, bookingId),
    initialRescheduleState,
  );

  const fullName = [customer.first_name, customer.last_name]
    .filter(Boolean)
    .join(" ");
  const start = new Date(startsAt);
  const end = new Date(endsAt);

  const endMinutes =
    startMinutes !== null ? startMinutes + durationMinutes : null;
  const timeInRange =
    startMinutes !== null &&
    startMinutes >= EARLIEST &&
    endMinutes !== null &&
    endMinutes <= LATEST;
  // The other jobs on the picked day. Overlap = the database will refuse the move (exclude
  // constraint); tooClose = allowed for staff, but under the 15 minutes customers get.
  const dayJobs = (selected ? (schedule[toDateString(selected)] ?? []) : [])
    .filter((job) => job.id !== bookingId)
    .map((job) => {
      const proposed =
        startMinutes !== null && endMinutes !== null
          ? { start: startMinutes, end: endMinutes }
          : null;
      const overlaps =
        proposed !== null &&
        proposed.start < job.end &&
        job.start < proposed.end;
      const tooClose =
        !overlaps && proposed !== null && conflictsWithBooking(proposed, job);
      return { ...job, overlaps, tooClose };
    });
  const hasOverlap = dayJobs.some((job) => job.overlaps);

  const unchanged =
    selected !== undefined &&
    toDateString(selected) === current.date &&
    startMinutes === current.minutes;

  if (!showForm) {
    return (
      <button
        type="button"
        onClick={() => setShowForm(true)}
        className="mt-5 h-10 w-full rounded-full border border-red-500 cursor-pointer font-bold text-red-500 hover:bg-red-950/40"
      >
        Reschedule
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="mt-5 space-y-4 border-t border-zinc-800 pt-4 text-sm"
    >
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        <div>
          <p className={heading}>Customer</p>
          <p>{fullName}</p>
        </div>
        <div>
          <p className={heading}>Phone</p>
          <p>{customer.phone ? formatPhone(customer.phone) : "—"}</p>
        </div>
        <div className="col-span-2">
          <p className={heading}>Currently</p>
          <p>
            {shopDayFormat.format(start)} · {shopTimeFormat.format(start)}–
            {shopTimeFormat.format(end)}
          </p>
        </div>
      </div>

      <div className="flex justify-center rounded-xl border border-zinc-800 bg-zinc-900/60 p-2">
        {/* Admin choice: any day from today on, including days the shop has no customer slots. */}
        <DayPicker
          mode="single"
          selected={selected}
          onSelect={setSelected}
          defaultMonth={selected}
          startMonth={new Date()}
          disabled={(date) => toDateString(date) < shopToday()}
          style={calendarTheme}
        />
      </div>

      {selected && (
        <div>
          <p className={heading}>Already booked that day</p>
          {dayJobs.length === 0 ? (
            <p className="mt-1 text-zinc-500">Nothing else booked.</p>
          ) : (
            <ul className="mt-1 space-y-1">
              {dayJobs.map((job) => (
                <li
                  key={job.id}
                  className={`flex items-center gap-2 rounded border px-2 py-1.5 ${
                    job.overlaps
                      ? "border-red-500 bg-red-950/40"
                      : job.tooClose
                        ? "border-amber-500 bg-amber-950/30"
                        : "border-zinc-800"
                  }`}
                >
                  <span
                    className={`size-2.5 shrink-0 rounded-full ${jobStyle(job.filmType).bgColor}`}
                  />
                  <span className="tabular-nums text-zinc-300">
                    {minutesTo12HourTime(job.start)}–
                    {minutesTo12HourTime(job.end)}
                  </span>
                  <span className="truncate">{job.name}</span>
                  {job.overlaps && (
                    <span className="ml-auto shrink-0 text-xs font-semibold text-red-400">
                      Overlaps
                    </span>
                  )}
                  {job.tooClose && (
                    <span className="ml-auto shrink-0 text-xs font-semibold text-amber-400">
                      Under 15 min gap
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <label className="block">
        <span className={heading}>Start time</span>
        <input
          type="time"
          step={900}
          min={toTimeValue(EARLIEST)}
          max={toTimeValue(LATEST - durationMinutes)}
          value={startMinutes !== null ? toTimeValue(startMinutes) : ""}
          onChange={(e) => setStartMinutes(fromTimeValue(e.target.value))}
          className="mt-1 block w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100 scheme-dark"
        />
      </label>

      {selected && startMinutes !== null && endMinutes !== null && (
        <p className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3 text-zinc-300">
          New time:{" "}
          <span className="font-semibold text-zinc-100">
            {selected.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}{" "}
            · {minutesTo12HourTime(startMinutes)}–
            {minutesTo12HourTime(endMinutes)}
          </span>
          {!timeInRange && (
            <span className="block text-red-400">
              Must start after 8:00 am and finish by 7:00 pm.
            </span>
          )}
          {hasOverlap && (
            <span className="block text-red-400">
              Overlaps another job on this day.
            </span>
          )}
        </p>
      )}

      {/* What the action reads: shop date + minutes after midnight, like book_appointment. */}
      {selected && (
        <input type="hidden" name="date" value={toDateString(selected)} />
      )}
      {startMinutes !== null && (
        <input type="hidden" name="minutes" value={startMinutes} />
      )}

      {state.status !== "idle" && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={
            state.status === "error" ? "text-red-400" : "text-emerald-400"
          }
        >
          {state.message}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setShowForm(false)}
          className="h-10 flex-1 rounded-full cursor-pointer border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
        >
          Cancel
        </button>
        <ConfirmButton
          label="Save new time"
          pendingLabel="Saving..."
          confirmText="Reschedule this booking?"
          confirmLabel="Yes, reschedule"
          disabled={!selected || !timeInRange || hasOverlap || unchanged}
          isPending={isPending}
          backClassName="w-full rounded-full border border-green-500/70 bg-green-500/10 px-5 py-3 font-semibold text-green-400 transition-colors hover:border-green-400 hover:bg-green-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-400 disabled:cursor-not-allowed disabled:opacity-40"
          className="h-10 flex-1 rounded-full border border-red-500 font-bold text-red-500 hover:bg-red-950/40 disabled:opacity-40"
        />
        {/* <button
          type="submit"
          disabled={
            isPending || !selected || !timeInRange || hasOverlap || unchanged
          }
          className="h-10 flex-1 rounded-full border border-red-500 font-bold text-red-500 hover:bg-red-950/40 disabled:opacity-40"
        >
          {isPending ? "Saving..." : "Save new time"}
        </button> */}
      </div>
    </form>
  );
}
