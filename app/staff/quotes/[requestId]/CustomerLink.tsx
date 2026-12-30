"use client";
import { useState } from "react";

// One color for the whole box, buttons included. Green: emailed, nothing left to do. Amber:
// the link works but staff have to send it themselves. Red is kept for real errors (no link).
const sentColors = {
  box: "border-emerald-700 bg-emerald-950/40",
  message: "text-emerald-300",
  button: "bg-emerald-600 text-white hover:bg-emerald-500",
};
const needsSendingColors = {
  box: "border-amber-600 bg-amber-950/40",
  message: "font-semibold text-amber-300",
  button: "bg-amber-500 text-black hover:bg-amber-400",
};

// What staff's own email or text says, by which link is in the box.
const wording = {
  quote: {
    subject: "Your Herrera Tinting quote",
    text: "your Herrera Tinting quote is ready",
  },
  booking: {
    subject: "Book your Herrera Tinting appointment",
    text: "you can book your Herrera Tinting appointment here",
  },
};

export type Customer = {
  firstName: string;
  email: string | null;
  phone: string | null;
};
// Shown once after sending. The database keeps only the link's hash, so it can't be shown again.
export default function CustomerLink({
  url,
  message,
  customer,
  kind,
  emailSent,
}: {
  url: string;
  message: string;
  customer: Customer;
  kind: keyof typeof wording;
  emailSent: boolean;
}) {
  const [copied, setCopied] = useState<"link" | "message" | null>(null);
  const colors = emailSent ? sentColors : needsSendingColors;
  const linkButtonClass = `rounded-lg px-4 py-2 text-sm font-semibold ${colors.button}`;
  const text = `Hi ${customer.firstName}, ${wording[kind].text}: ${url}`;

  async function copy(what: "link" | "message") {
    await navigator.clipboard.writeText(what === "link" ? url : text);
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className={`rounded-xl border p-4 ${colors.box}`}>
      <p
        // role="alert" so a screen reader announces that staff still need to send the link.
        role={emailSent ? undefined : "alert"}
        className={`text-sm ${colors.message}`}
      >
        {message}
      </p>
      <input
        readOnly
        value={url}
        aria-label="Customer link"
        onFocus={(e) => e.target.select()}
        className="mt-3 w-full rounded-lg border border-zinc-800 bg-black px-3 py-2 text-sm text-zinc-100"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {customer.email && (
          // Opens the device's mail app with the email filled in. Works wherever a mail
          // app is set up; if none is, the copy buttons are the fallback.
          <a
            href={`mailto:${customer.email}?subject=${encodeURIComponent(wording[kind].subject)}&body=${encodeURIComponent(text)}`}
            className={linkButtonClass}
          >
            Email customer
          </a>
        )}
        {customer.phone && (
          // Opens the device's texting app with the message filled in; staff press send.
          // "?&body=" rather than "?body=": iPhones and Androids both understand it.
          <a
            href={`sms:+1${customer.phone}?&body=${encodeURIComponent(text)}`}
            className={linkButtonClass}
          >
            Text customer
          </a>
        )}
        <button
          type="button"
          onClick={() => copy("message")}
          className={linkButtonClass}
        >
          {copied === "message" ? "Copied" : "Copy message"}
        </button>
        <button
          type="button"
          onClick={() => copy("link")}
          className={linkButtonClass}
        >
          {copied === "link" ? "Copied" : "Copy link"}
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-400">
        If Email customer or Text customer doesn&apos;t open an app, use Copy
        message and paste it into your email or text. The full link isn&apos;t stored, so it
        can&apos;t be shown again after you leave this page.
      </p>
    </div>
  );
}
