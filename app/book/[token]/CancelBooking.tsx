"use client";

import { useActionState } from "react";
import { cancelBooking } from "@/app/actions/user/cancelBooking";
import ConfirmButton from "@/app/components/ConfirmButton";

// Only the token is sent: cancelBooking finds the booking from it on the server.
export default function CancelBooking({ token }: { token: string }) {
  const [state, formAction, isPending] = useActionState(cancelBooking, {
    message: null,
  });

  return (
    <form action={formAction} className="mt-6 space-y-3">
      <input type="hidden" name="token" value={token} />
      {/* No onConfirm, so its "Yes" button submits this form. */}
      <ConfirmButton
        label="Cancel appointment"
        pendingLabel="Cancelling..."
        confirmText="Cancel this appointment? This can't be undone, and you'll need to text us to book a new time."
        confirmLabel="Yes, cancel it"
        backLabel="Keep it"
        isPending={isPending}
        // Neutral "Keep it", so only the destructive "Yes, cancel it" is red.
        backClassName="rounded-xl border border-zinc-600 bg-zinc-800 px-5 py-3 font-semibold text-zinc-100 transition-colors hover:border-zinc-400 hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-300 disabled:cursor-not-allowed disabled:opacity-40"
        className="w-full rounded-full border border-red-500 px-4 py-2 font-semibold text-red-400 transition-colors hover:bg-red-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
      />
      {state.message && (
        <p role="alert" className="text-sm text-red-400">
          {state.message}
        </p>
      )}
    </form>
  );
}
