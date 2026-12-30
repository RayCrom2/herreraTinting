import "server-only";
import { Resend } from "resend";
import { CONTACT } from "@/app/(site)/site";
import {
  customerLineItems,
  filmLabels,
  formatMinutes,
  formatMoney,
  formatPhone,
  formatProperNoun,
  quoteTotalCents,
} from "@/app/lib/quote";
import { paymentPageUrl, siteUrl } from "@/app/lib/quoteLinks";
import { renderEmailHtml, renderEmailText, type EmailBlock, type ReceiptRow } from "@/app/lib/emailHtml";

type EmailContent = { subject: string; paragraphs: EmailBlock[] };

// What bookAppointment reads back after booking: the shape of its booking_links select.
export type BookingEmailDetails = {
  bookings: { starts_at: string; ends_at: string };
  quote_links: {
    quote_requests: {
      first_name: string;
      last_name?: string | null; // only bookAppointment selects it, for the owner email
      email: string | null;
      phone?: string | null; // same: only for the owner email
      vehicle_make: string | null;
      vehicle_model: string | null;
      vehicle_year: number | null;
      confirmed_at: string | null;
    };
    quotes: {
      removal_price_cents: number | null;
      film_type: string | null;
      quote_items: { install_price_cents: number | null; section: string; removal: boolean }[];
    };
  };
};

// The vehicle columns of a quote request, as selected from quote_requests.
export type VehicleDetails = Pick<
  BookingEmailDetails["quote_links"]["quote_requests"],
  "vehicle_year" | "vehicle_make" | "vehicle_model"
>;

// The shop's time zone, as in shopDateFormat, so times read right wherever the server runs.
const appointmentDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const appointmentTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hour: "numeric",
  minute: "2-digit",
});

// The itemized quote for the booking emails. Same lines as the customer's quote page:
// install lines, then removal, then the free lifetime warranty, then the total.
function quoteReceipt(quote: BookingEmailDetails["quote_links"]["quotes"]): EmailBlock {
  const rows: ReceiptRow[] = customerLineItems(quote.quote_items).map((item) => ({
    label: item.label,
    detail: item.detail,
    amount: formatMoney(item.install_price_cents),
  }));
  // A removal-only quote's total is already all removal, so the line would repeat it.
  if (quote.film_type && quote.removal_price_cents) {
    rows.push({ label: "Tint removal", amount: formatMoney(quote.removal_price_cents) });
  }
  // The warranty covers the film, so a removal-only job doesn't list it.
  if (quote.film_type) {
    rows.push({ label: "Lifetime warranty", amount: "FREE", free: true });
  }
  return {
    receipt: {
      heading: quote.film_type ? filmLabels[quote.film_type] : "Tint removal",
      rows,
      total: formatMoney(quoteTotalCents(quote)),
    },
  };
}

// The shop's address as a Google Maps link, for the booking emails.
const LOCATION_LINE = `**Location:** [${CONTACT.address}](${CONTACT.mapsUrl})`;

// "2019 Honda Civic"; columns can be null for leads added by hand, so missing parts are left out.
function vehicleName({ vehicle_year, vehicle_make, vehicle_model }: VehicleDetails) {
  return [vehicle_year, formatProperNoun(vehicle_make ?? ""), formatProperNoun(vehicle_model ?? "")]
    .filter(Boolean)
    .join(" ");
}

// "Maria Lopez" for the owner emails; last_name is null for leads added by hand.
export function customerFullName(first_name: string, last_name?: string | null) {
  return [first_name, last_name ?? ""].map(formatProperNoun).filter(Boolean).join(" ");
}

// The words of each email, by keyType. Sent as both plain text and html (app/lib/emailHtml.ts);
// the html escapes every value, so customer-typed text (their name) can't inject markup.
// A { button } block is a red button in html and its bare URL in plain text.
function buildEmail(
  keyType: string,
  {
    recipientName,
    code,
    link,
    booking,
    note,
    startsAt,
    vehicle: requestVehicle,
    phone,
  }: {
    recipientName: string;
    code?: string;
    link?: string;
    booking?: BookingEmailDetails;
    note?: string;
    startsAt?: string;
    vehicle?: VehicleDetails;
    phone?: string | null;
  },
): EmailContent {
  switch (keyType) {
    case "verify": {
      if (!code) throw new Error("The verify email needs a code");
      const paragraphs: EmailBlock[] = [
        `Hi ${recipientName},`,
        `Thanks for requesting a quote from Herrera Tinting. To confirm this is your email address, enter this code on the quote form:`,
        { code },
        `The code expires in 10 minutes. If it runs out, you can request a new one from the form.`,
      ];
      // The /verify/[token] link, for when they've closed the form. Optional until that route exists.
      if (link) {
        paragraphs.push(`Closed the page already? Confirm here instead: ${link}`);
      }
      paragraphs.push(
        `Didn't request a quote? You can ignore this email; nothing happens unless the code is entered. If you keep getting these, call or text us at ${CONTACT.phoneDisplay}.`,
        `Herrera Tinting`,
      );
      return {
        // Code in the subject so it shows in the phone's notification without opening the email.
        subject: `${recipientName}, your Herrera Tinting code is ${code}`,
        paragraphs,
      };
    }
    case "verified": {
      return {
        subject: `${recipientName}, we've received your Herrera Tinting quote request`,
        paragraphs: [
          `Hi ${recipientName},`,
          `Thanks for confirming your email. Your quote request is in, and you can expect your quote from us within 24 hours.`,
          `Questions in the meantime? Call or text us at ${CONTACT.phoneDisplay}.`,
          `Herrera Tinting`,
        ],
      };
    }
    case "send_quote_link": {
      if (!link) throw new Error("The send_quote_link email needs a link");
      const paragraphs: EmailBlock[] = [
        `Hi ${recipientName},`,
        `Your quote from **Herrera Tinting** is ready. Open the link below to see your options and pricing, and pick the one you'd like:`,
      ];
      // Staff's "Note To Customer" from the pricing form, the same note the quote page shows.
      if (note) paragraphs.push({ note });
      paragraphs.push(
        { button: "View your quote", url: link },
        `The link works for **14 days**. Once you accept, you'll be able to book your appointment.`,
        `Questions about your quote? Call or text us at ${CONTACT.phoneDisplay}.`,
        `Herrera Tinting`,
      );
      return {
        subject: `${recipientName}, your Herrera Tinting quote is ready`,
        paragraphs,
      };
    }
    case "send_booking_link": {
      if (!link) throw new Error("The send_booking_link email needs a link");
      return {
        subject: `${recipientName}, book your Herrera Tinting appointment`,
        paragraphs: [
          `Hi ${recipientName},`,
          `Thanks for accepting your quote. If you didn't finish booking, you can pick your appointment time here:`,
          { button: "Book your appointment", url: link },
          `The link works for **14 days** and can be used once.`,
          `Questions? Call or text us at ${CONTACT.phoneDisplay}.`,
          `Herrera Tinting`,
        ],
      };
    }
    case "booking_confirmation": {
      if (!booking) throw new Error("The booking_confirmation email needs the booking details");
      const { starts_at, ends_at } = booking.bookings;
      const start = new Date(starts_at);
      const end = new Date(ends_at);
      const day = appointmentDay.format(start);
      const lengthMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
      const vehicle = vehicleName(booking.quote_links.quote_requests);

      const paragraphs: EmailBlock[] = [
        `Hi ${recipientName},`,
        `You're booked! Here are the details of your appointment:`,
        [
          `Date: ${day}`,
          `Drop-off: ${appointmentTime.format(start)}`,
          `Estimated finish: ${appointmentTime.format(end)} (about ${formatMinutes(lengthMinutes)})`,
        ].join("\n"),
        LOCATION_LINE,
      ];
      if (vehicle) paragraphs.push(`Vehicle: ${vehicle}`);
      paragraphs.push(
        quoteReceipt(booking.quote_links.quotes),
        `Payments can be made in cash or in any of the ways listed on our payment page:`,
        { button: "Payment options", url: paymentPageUrl() },
        `Need to change your appointment? Call or text us at ${CONTACT.phoneDisplay}.`,
        `Herrera Tinting`,
      );
      return {
        subject: `${recipientName}, your Herrera Tinting appointment is booked for ${day}`,
        paragraphs,
      };
    }
    case "reminder_day_before": {
      if (!booking) throw new Error("The reminder_day_before email needs the booking details");
      const start = new Date(booking.bookings.starts_at);
      const vehicle = vehicleName(booking.quote_links.quote_requests);
      return {
        subject: `${recipientName}, see you tomorrow at ${appointmentTime.format(start)}`,
        paragraphs: [
          `Hi ${recipientName},`,
          // "your vehicle" when the request has none on file (leads added by hand).
          `A reminder that your ${vehicle || "vehicle"} is booked with Herrera Tinting tomorrow, ${appointmentDay.format(start)}, with drop-off at ${appointmentTime.format(start)}.`,
          LOCATION_LINE,
          `Here's what we'll be doing:`,
          quoteReceipt(booking.quote_links.quotes),
          `Payments can be made in cash or in any of the ways listed on our payment page:`,
          { button: "Payment options", url: paymentPageUrl() },
          `Can't make it? Call or text us at ${CONTACT.phoneDisplay} so we can free up the time.`,
          `Herrera Tinting`,
        ],
      };
    }
    case "reminder_hour_before": {
      if (!booking) throw new Error("The reminder_hour_before email needs the booking details");
      const time = appointmentTime.format(new Date(booking.bookings.starts_at));
      return {
        // Short subject: read on a phone notification, maybe while they're already driving over.
        subject: `${recipientName}, see you at ${time} today`,
        paragraphs: [
          `Hi ${recipientName},`,
          `Just a reminder that your Herrera Tinting appointment is in about an hour, with drop-off at ${time}.`,
          LOCATION_LINE,
          quoteReceipt(booking.quote_links.quotes),
          `Running late or can't make it? Call or text us at ${CONTACT.phoneDisplay}.`,
          `Herrera Tinting`,
        ],
      };
    }
    case "review_request": {
      // The review page's URL, passed in by the caller so it lives in one place.
      if (!link) throw new Error("The review_request email needs a link");
      return {
        subject: `${recipientName}, how's your new tint?`,
        paragraphs: [
          `Hi ${recipientName},`,
          `Thanks again for choosing Herrera Tinting. We hope you're enjoying your new tint!`,
          `If you have a minute, a quick review helps a small local shop like ours more than you'd think:`,
          { button: "Leave a review", url: link },
          `Anything not right with your tint? Call or text us at ${CONTACT.phoneDisplay} and we'll make it right.`,
          `Herrera Tinting`,
        ],
      };
    }
    case "staff_cancelled_booking": {
      if (!startsAt) throw new Error("The staff_cancelled_booking email needs the appointment's start time");
      const start = new Date(startsAt);
      const day = appointmentDay.format(start);
      return {
        subject: `${recipientName}, your Herrera Tinting appointment for ${day} is cancelled`,
        paragraphs: [
          `Hi ${recipientName},`,
          `Your Herrera Tinting appointment for **${day} at ${appointmentTime.format(start)}** has been cancelled.`,
          `To book a new time, or if you have any questions, call or text us at ${CONTACT.phoneDisplay}.`,
          `Herrera Tinting`,
        ],
      };
    }
    // The owner_* emails go to the shop (notifyOwner), so recipientName is the customer's name.
    case "owner_new_quote": {
      if (!requestVehicle) throw new Error("The owner_new_quote email needs the vehicle details");
      return {
        subject: `New quote request: ${recipientName}`,
        paragraphs: [
          `**${recipientName}** is waiting for a quote.`,
          [
            `Vehicle: ${vehicleName(requestVehicle) || "not on file"}`,
            `Phone: ${phone ? formatPhone(phone) : "not on file"}`,
          ].join("\n"),
          `They've been told to expect it within 24 hours.`,
          { button: "Open the dashboard", url: `${siteUrl()}/staff` },
        ],
      };
    }
    case "owner_booking": {
      if (!booking) throw new Error("The owner_booking email needs the booking details");
      const start = new Date(booking.bookings.starts_at);
      const end = new Date(booking.bookings.ends_at);
      const day = appointmentDay.format(start);
      const vehicle = vehicleName(booking.quote_links.quote_requests);
      const customerPhone = booking.quote_links.quote_requests.phone;
      return {
        subject: `New booking: ${recipientName}, ${day} at ${appointmentTime.format(start)}`,
        paragraphs: [
          `**${recipientName}** is scheduled for ${day}.`,
          [
            `Vehicle: ${vehicle || "not on file"}`,
            `Phone: ${customerPhone ? formatPhone(customerPhone) : "not on file"}`,
            `Drop-off: ${appointmentTime.format(start)}`,
            `Estimated finish: ${appointmentTime.format(end)}`,
          ].join("\n"),
          quoteReceipt(booking.quote_links.quotes),
        ],
      };
    }
    case "owner_cancellation": {
      if (!startsAt) throw new Error("The owner_cancellation email needs the appointment's start time");
      const start = new Date(startsAt);
      const day = appointmentDay.format(start);
      const time = appointmentTime.format(start);
      return {
        subject: `Cancelled: ${recipientName}, ${day} at ${time}`,
        paragraphs: [`**${recipientName}** cancelled their appointment for ${day} at ${time}.`],
      };
    }
    case "owner_staff_cancellation": {
      if (!startsAt) throw new Error("The owner_staff_cancellation email needs the appointment's start time");
      const start = new Date(startsAt);
      const day = appointmentDay.format(start);
      const time = appointmentTime.format(start);
      return {
        subject: `Cancelled by staff: ${recipientName}, ${day} at ${time}`,
        paragraphs: [`Staff cancelled **${recipientName}**'s appointment for ${day} at ${time}.`],
      };
    }
    default:
      throw new Error(`No email content for keyType "${keyType}"`);
  }
}

// The logo and quick links in every html email. Absolute URLs: they're opened from the inbox.
// The logo is a PNG copy of logo.webp, because Outlook doesn't show WebP images.
function emailLinks() {
  return {
    logoUrl: `${siteUrl()}/images/email-logo.png`,
    siteUrl: siteUrl(),
    paymentUrl: paymentPageUrl(),
    email: CONTACT.email,
    phoneDisplay: CONTACT.phoneDisplay,
    phoneHref: CONTACT.phoneHref,
    city: CONTACT.city,
  };
}

// Sender of the owner_* emails. The domain must be verified in Resend, or they're rejected.
const OWNER_EMAIL_FROM = "Herrera Tinting <no-reply@herreratinting.com>";

interface resendKeysProps {
    key: string | undefined;
    message: string;
}

const resendKeys: Record<string, resendKeysProps> = {
    verify: {key: process.env.RESEND_API_KEY_VERIFY_EMAIL, message: "This is what you would see after submitting a quote, but still needing to verify email"},
    verified: {key: process.env.RESEND_API_KEY_QUOTE_RECEIVED, message: "Sent once the code is confirmed: the request is in, quote within 24 hours"},
    send_quote_link: {key: process.env.RESEND_API_KEY_SEND_QUOTE_LINK, message: "Sent once the quote has been locked and sent to the customer's email"},
    send_booking_link: {key: process.env.RESEND_API_KEY_SEND_BOOKING_LINK, message: "Sent once the customer accepts a quote: the link to book their appointment"},
    booking_confirmation: {key: process.env.RESEND_API_KEY_BOOKING_CONFIRMATION, message: "Sent once the customer books: appointment date and times, vehicle, film and the itemized quote"},
    reminder_day_before: {key: process.env.RESEND_API_KEY_REMINDER_DAY_BEFORE, message: "Sent at 8:00 AM the day before the appointment: date, drop-off time and vehicle"},
    reminder_hour_before: {key: process.env.RESEND_API_KEY_REMINDER_HOUR_BEFORE, message: "Sent 1 hour before the appointment: drop-off time"},
    review_request: {key: process.env.RESEND_API_KEY_REVIEW_REQUEST, message: "Sent 1 week after a completed appointment: asks the customer for a review"},
    owner_new_quote: {key: process.env.RESEND_API_KEY_OWNER_NEW_QUOTE, message: "Sent to the owner once a customer verifies their email: who is waiting for a quote and their vehicle"},
    owner_booking: {key: process.env.RESEND_API_KEY_OWNER_BOOKING_NOTIFICATION, message: "Sent to the owner when a customer books: who, when, vehicle and the itemized quote"},
    owner_cancellation: {key: process.env.RESEND_API_KEY_OWNER_CANCELLATION_NOTIFICATION, message: "Sent to the owner when a customer cancels: who and the date/time they were booked"},
    // Both staff-cancellation emails share one key.
    staff_cancelled_booking: {key: process.env.RESEND_API_KEY_OWNER_CANCEL_BOOKING, message: "Sent to the customer when staff cancel their appointment: the date/time it was booked for"},
    owner_staff_cancellation: {key: process.env.RESEND_API_KEY_OWNER_CANCEL_BOOKING, message: "Sent to the owner when staff cancel a booking: who and the date/time they were booked"},
  }


export async function sendEmail({
recipient,
recipientName,
keyType,
link,
code,
booking,
note,
startsAt,
vehicle,
phone,
}:
{
recipient: string;
recipientName: string;
keyType: keyof typeof resendKeys;
link?: string;
code?: string;
booking?: BookingEmailDetails; // the booking_confirmation and reminder emails use it
note?: string; // staff's note to the customer; only the send_quote_link email uses it
startsAt?: string; // the cancelled appointment's start; only the cancellation emails use it
vehicle?: VehicleDetails; // only the owner_new_quote email uses it
phone?: string | null; // the customer's; only the owner_new_quote email uses it
}): Promise<boolean> { // true only when Resend accepted the email; every failure is logged here

    const key = resendKeys[keyType].key;
    const toOwner = keyType.startsWith("owner_");
    const from = toOwner ? OWNER_EMAIL_FROM : process.env.EMAIL_AUTO_REPLY;

    if (!key || !from) {
        console.error(`[confirmation] Missing resendKeys[${keyType}]`);
        return false;
    }
    // No address, nothing sent: report it as not sent so the caller doesn't think it went out.
    if (!recipient) return false;

  try {
    // Inside the try so a buildEmail mistake (e.g. no code) returns false instead of crashing the caller.
    const { subject, paragraphs } = buildEmail(keyType, { recipientName, code, link, booking, note, startsAt, vehicle, phone });
    const resend = new Resend(key);
    const { error } = await resend.emails.send({
      from,
      to: recipient,
      // Customer replies go to EMAIL_AUTO_REPLY; owner emails are no-reply.
      replyTo: from,
      subject,
      // Both bodies: inboxes show the html; the text is for clients that can't, and spam
      // filters trust an email more when it carries both.
      text: renderEmailText(paragraphs),
      html: renderEmailHtml({
        subject,
        blocks: paragraphs,
        links: emailLinks(),
        toOwner, // no "Need help?" links in the shop's own emails
      }),
    });
    if (error) {
      console.error("[confirmation] Resend returned an error:", error);
      return false;
    }
    return true;
  } catch (cause) {
    console.error("[confirmation] Send threw:", cause);
    return false;
  }
}

// The shop's own notice of a new quote request, booking or cancellation, sent to OWNER_EMAIL.
export async function notifyOwner({
  keyType,
  customerName,
  booking,
  startsAt,
  vehicle,
  phone,
}: {
  keyType: "owner_new_quote" | "owner_booking" | "owner_cancellation" | "owner_staff_cancellation";
  customerName: string;
  booking?: BookingEmailDetails;
  startsAt?: string;
  vehicle?: VehicleDetails;
  phone?: string | null;
}): Promise<boolean> {
  const owner = process.env.OWNER_EMAIL;
  if (!owner) {
    console.error(`[owner] OWNER_EMAIL isn't set, so the ${keyType} email wasn't sent`);
    return false;
  }
  return sendEmail({ recipient: owner, recipientName: customerName, keyType, booking, startsAt, vehicle, phone });
}