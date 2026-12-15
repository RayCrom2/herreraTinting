"use client";

import { BookingStatus } from "@/app/lib/booking";
import { useActionState } from "react";
import { changeBookingStatus } from "@/app/actions/staff/changeBookingStatus";
import type { ChangeState } from "@/app/actions/staff/changeBookingStatus";
import ConfirmButton from "@/app/components/ConfirmButton";

// What the pop-up asks for each status staff can set. Each move is one-way from this screen.
const CONFIRM_TEXT: Partial<Record<BookingStatus, string>> = {
  in_progress: "Start this job? It'll show as in progress on the calendar.",
  completed: "Mark this job as complete?",
  no_show: "Mark this booking as a no-show? This can't be undone here.",
};

export default function ChangeStatus({
  bookingId,
  newStatus,
  label,
  className,
}: {
  bookingId: string;
  newStatus: BookingStatus;
  label: string;
  className: string;
}) {
  const [state, formAction, isPending] = useActionState(
    changeBookingStatus.bind(null, bookingId),
    { message: null } satisfies ChangeState,
  );

  // Submitting the form builds the FormData (here, just status=newStatus) and calls the
  // action inside a transition, so isPending works. ConfirmButton has no onConfirm,
  // so its "Yes" button is the one that submits this form.
  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="status" value={newStatus} />
      <ConfirmButton
        label={label}
        confirmText={CONFIRM_TEXT[newStatus] ?? `${label}?`}
        confirmLabel={label}
        isPending={isPending}
        className={className}
      />
      {state.message && (
        <p role="alert" className="text-sm text-red-400">
          {state.message}
        </p>
      )}
    </form>
  );
}
