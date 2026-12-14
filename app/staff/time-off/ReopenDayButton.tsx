"use client";

import { useActionState } from "react";
import { reopenDay } from "@/app/actions/staff/reopenDay";
import { initialOpenDayState } from "@/app/lib/booking";
import ConfirmButton from "@/app/components/ConfirmButton";

// One per row in "Upcoming closed days". Each row has its own useActionState, so a
// pending or failed reopen only affects that row.
export default function ReopenDayButton({
  date,
  label,
}: {
  date: string; // "YYYY-MM-DD", the closed shop day
  label: string; // "Thursday, December 25", formatted by the page
}) {
  const [state, formAction, isPending] = useActionState(
    reopenDay,
    initialOpenDayState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="date" value={date} />
      {/* No onConfirm, so "Yes" submits this form. */}
      <ConfirmButton
        label="Reopen"
        pendingLabel="Reopening..."
        confirmText={`Reopen ${label}? Customers will be able to book it again.`}
        confirmLabel="Yes, reopen"
        isPending={isPending}
        className="rounded-full border border-zinc-600 px-3 py-1 text-xs font-semibold text-zinc-300 hover:border-zinc-400 hover:bg-zinc-800 disabled:opacity-40"
        confirmClassName="w-full rounded-full border border-green-500/70 bg-green-500/10 px-5 py-3 font-semibold text-green-400 transition-colors hover:border-green-400 hover:bg-green-500/20 disabled:opacity-40"
      />
      {/* Success needs no message: refresh() re-renders the page and this row disappears. */}
      {state.status === "error" && (
        <p role="alert" className="text-xs text-red-400">
          {state.message}
        </p>
      )}
    </form>
  );
}
