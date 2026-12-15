"use client";

import { startTransition, useActionState } from "react";
import ConfirmButton from "@/app/components/ConfirmButton";
import { initialSendState } from "@/app/lib/quote";
import { resendBookingLink } from "@/app/actions/staff/resendBookingLink";
import CustomerLink, { type Customer } from "./CustomerLink";

export default function RecreateBookingLink({
  requestId,
  customer,
}: {
  requestId: string;
  customer: Customer;
}) {
  const [sendState, resendBookingLinkAction, isSending] = useActionState(
    resendBookingLink.bind(null, requestId),
    initialSendState,
  );

  // Only runs after "Yes" in ConfirmButton, so there's no confirm check here.
  function handleSend() {
    startTransition(() => resendBookingLinkAction());
  }

  return (
    <div className="space-y-3">
      <ConfirmButton
        label="Resend Booking link"
        pendingLabel="Resending..."
        confirmText="Resend this booking link? Previous link will be revoked."
        confirmLabel="Yes, resend"
        isPending={isSending}
        onConfirm={handleSend}
        // Green "Go back", so the safe choice stands apart from the red "Yes, resend".
        className="w-full rounded-full border border-green-500/70 bg-green-500/10 px-5 py-3 font-semibold text-green-400 transition-colors hover:border-green-400 hover:bg-green-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-400 disabled:cursor-not-allowed disabled:opacity-40"
      />

      {sendState.status === "error" && (
        <p role="alert" className="text-sm text-red-400">
          {sendState.message}
        </p>
      )}
      {sendState.url && (
        <CustomerLink
          url={sendState.url}
          message={sendState.message}
          customer={customer}
          // resendBookingLink doesn't email yet; switch to sendState.status === "sent" once it does.
          emailSent={false}
        />
      )}
    </div>
  );
}
