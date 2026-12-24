"use client";
import { useActionState } from "react";
import {
  staffCancelBooking,
  StaffCancelState,
} from "@/app/actions/staff/staffCancelBooking";
import ConfirmButton from "@/app/components/ConfirmButton";

export default function StaffCancelBooking({
  bookingId,
}: {
  bookingId: string;
}) {
  const initialCancelState: StaffCancelState = { message: null };
  const [state, formAction, isPending] = useActionState(
    staffCancelBooking.bind(null, bookingId),
    initialCancelState,
  );

  return (
    <form action={formAction}>
      <ConfirmButton
        label="Cancel booking"
        pendingLabel="Cancelling..."
        confirmText="Are you sure you want to cancel this booking?"
        confirmLabel="Yes, cancel it"
        backLabel="Keep it"
        isPending={isPending}
        className="min-h-10 w-full rounded-full border border-red-500 bg-red-600 px-4 font-bold text-white transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-40"
      />
      {state.message && (
        <p role="alert" className="text-sm text-red-400">
          {state.message}
        </p>
      )}
    </form>
  );
}
