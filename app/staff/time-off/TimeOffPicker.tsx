"use client";

import { useActionState, useState, type CSSProperties } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { appointmentSlotsByDay, toDateString } from "@/app/lib/schedule";
import { initialCloseDayState } from "@/app/lib/booking";
import { closeDay } from "@/app/actions/staff/closeDay";

// react-day-picker is themed through CSS variables on its root element.
const calendarTheme = {
  "--rdp-accent-color": "#f87171", // red-400, matches the staff accent
  "--rdp-accent-background-color": "#3f1d1d",
  "--rdp-today-color": "#f87171",
  "--rdp-disabled-opacity": "0.3",
} as CSSProperties;

export default function TimeOffPicker({
  today,
  closedDays,
  bookedDays,
}: {
  today: string; // "YYYY-MM-DD", shop date from the server (not the browser's clock)
  closedDays: string[]; // "YYYY-MM-DD", already closed
  bookedDays: string[]; // "YYYY-MM-DD", have a scheduled or in-progress job
}) {
  const [selected, setSelected] = useState<Date[]>([]);
  const [state, formAction, isPending] = useActionState(
    closeDay,
    initialCloseDayState,
  );

  // Clear the selection once a close succeeds. Done during render when a new result arrives
  // (React's pattern for "reset state when something changes"), not in an effect.
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    if (state.status === "saved") setSelected([]);
  }

  const closed = new Set(closedDays);
  const booked = new Set(bookedDays);

  // DayPicker hands us dates at local midnight, so toDateString (local fields) gives the
  // calendar day shown in the grid.
  const isClosed = (date: Date) => closed.has(toDateString(date));
  const isBooked = (date: Date) => booked.has(toDateString(date));
  const isPast = (date: Date) => toDateString(date) < today;
  // Weekdays the shop never opens (e.g. Sunday): nothing to take off. getDay() is 0 (Sun)–6 (Sat),
  // the same order as appointmentSlotsByDay.
  const isClosedWeekday = (date: Date) =>
    appointmentSlotsByDay[date.getDay()].length === 0;

  const [year, month] = today.split("-").map(Number);
  const startMonth = new Date(year, month - 1, 1); // month is 0-based here

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div className="flex justify-center rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
        <DayPicker
          mode="multiple"
          selected={selected}
          onSelect={(days) => setSelected(days ?? [])}
          startMonth={startMonth}
          disabled={[isPast, isClosedWeekday, isClosed, isBooked]}
          modifiers={{ closed: isClosed, booked: isBooked }}
          modifiersClassNames={{
            closed: "line-through",
            booked: "underline decoration-dotted",
          }}
          style={calendarTheme}
        />
      </div>

      <p className="text-center text-xs text-zinc-400">
        <span className="line-through">12</span> = already closed ·{" "}
        <span className="underline decoration-dotted">12</span> = has bookings
      </p>

      {/* One input per day; closeDay reads them with formData.getAll("date"). */}
      {selected.map((day) => (
        <input
          key={toDateString(day)}
          type="hidden"
          name="date"
          value={toDateString(day)}
        />
      ))}

      <button
        type="submit"
        disabled={isPending || selected.length === 0}
        className="w-full rounded-lg bg-red-500 px-4 py-3 font-semibold text-white transition-colors hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending
          ? "Closing..."
          : selected.length === 0
            ? "Pick days to close"
            : `Close ${selected.length} ${selected.length === 1 ? "day" : "days"}`}
      </button>

      {state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={`text-sm ${state.status === "error" ? "text-red-400" : "text-green-400"}`}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
