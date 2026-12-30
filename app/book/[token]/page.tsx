import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import Image from "next/image";
import {
  isLinkExpired,
  TOKEN,
  hashToken,
  paymentPageUrl,
} from "../../lib/quoteLinks";
import DatePicker from "./DatePicker";
import { supabase as admin } from "@/app/lib/supabase/admin";
import {
  filmLabels,
  formatMinutes,
  formatPhone,
  formatProperNoun,
  quoteTotalCents,
  formatMoney,
} from "@/app/lib/quote";
import {
  earliestBookableDate,
  latestBookableDate,
  shopDayFormat,
  shopTimeFormat,
  toShopTime,
} from "@/app/lib/schedule";
import {
  ACTIVE_BOOKING_STATUSES,
  type BookingsByDate,
  type BookingStatus,
} from "@/app/lib/booking";
import SaveLink from "./SaveLink";
import CancelBooking from "./CancelBooking";
import { CONTACT } from "@/app/(site)/site";

// The shop's address, linking to Google Maps for directions. Used in the summary cards.
function LocationRow() {
  return (
    <>
      <dt className="text-zinc-400">Location</dt>
      <dd className="font-medium">
        <a
          href={CONTACT.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-red-400 underline hover:text-red-300"
        >
          {CONTACT.address}
        </a>
      </dd>
    </>
  );
}

export const metadata: Metadata = {
  title: "Book Your Herrera Tinting Appointment",
  // The URL is a secret: keep it out of search engines and out of Referer headers sent to other sites.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function StatusMessage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="block">
      <h1 className="mt-3 text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-zinc-400">{children}</p>
    </div>
  );
}

// Each embed follows a many-to-one foreign key, so each is a single object, not an array.
type BookingLink = {
  id: string;
  status: "active" | "used" | "revoked";
  expires_at: string;
  quote_links: {
    quote_requests: {
      vehicle_year: number | null;
      vehicle_make: string | null;
      vehicle_model: string | null;
    };
    accepted_quote: {
      film_type: string | null; // null for removal-only jobs
      duration_minutes: number | null;
      removal_price_cents: number | null;
      quote_items: {
        install_price_cents: number | null;
      }[];
    } | null;
  };
};

async function BookAppointment({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!TOKEN.test(token)) notFound();

  const { data: link, error } = await admin
    .from("booking_links")
    .select(
      `
      id, status, expires_at,
      quote_links (
        quote_requests (vehicle_year, vehicle_make, vehicle_model),
        accepted_quote:quotes!quote_links_accepted_quote_fkey (film_type, duration_minutes, removal_price_cents, quote_items( install_price_cents ))
      )
      `,
    )
    .eq("token_hash", hashToken(token))
    .maybeSingle<BookingLink>();

  if (error) throw new Error(`Failed to load quote link: ${error.message}`);
  // Unknown and revoked links look the same, so the page doesn't reveal which links once existed.
  if (!link || link.status === "revoked") notFound();

  await connection(); // the expiry check reads the current time, so it must run per request

  if (link.status === "used") {
    // booking_link_id is unique, so a used link has at most one booking.
    const { data: booking, error: bookingError } = await admin
      .from("bookings")
      .select(
        "starts_at, ends_at, status, booking_links ( quote_links (quote_requests (first_name, last_name, email, phone, vehicle_year, vehicle_make, vehicle_model)))",
      )
      .eq("booking_link_id", link.id)
      .maybeSingle<{
        starts_at: string;
        ends_at: string;
        status: BookingStatus;
        booking_links: {
          quote_links: {
            quote_requests: {
              first_name: string;
              last_name: string | null;
              email: string | null;
              phone: string | null;
              vehicle_year: number | null;
              vehicle_make: string | null;
              vehicle_model: string | null;
            };
          };
        };
      }>();
    if (bookingError)
      throw new Error(`Failed to load booking: ${bookingError.message}`);

    // No booking row shouldn't happen (the RPC marks the link used and inserts in one
    // transaction), but fall back to the plain message rather than failing the page.
    if (!booking) {
      return (
        <StatusMessage title="You're already booked">
          This link has already been used to schedule your appointment. Text us
          if you need to change it.
        </StatusMessage>
      );
    }

    const customer = booking.booking_links.quote_links.quote_requests;
    const customerName = [customer.first_name, customer.last_name]
      .filter(Boolean)
      .join(" ");
    const vehicle = [
      customer.vehicle_year,
      customer.vehicle_make,
      customer.vehicle_model,
    ]
      .filter(Boolean)
      .join(" ");
    const quote = link.quote_links.accepted_quote;
    const filmType = quote?.film_type ?? "Removal";
    const totalPrice = quote
      ? quoteTotalCents({
          removal_price_cents: quote.removal_price_cents,
          quote_items: quote.quote_items,
        })
      : null;

    if (booking?.status === "cancelled") {
      return (
        <>
          <div className="flex pt-4 gap-2">
            <Image
              src="/images/logo.webp"
              alt=""
              width={80}
              height={80}
              preload
              className="size-20 rounded-[26px] object-cover shadow-[0_0_0_1px_var(--color-chrome)] right-0"
            />
            <StatusMessage title="This appointment was cancelled">
              Text us at{" "}
              <a
                href="tel:+17075089273"
                className="text-red-400 underline hover:text-red-300"
              >
                707-508-9273
              </a>{" "}
              if you&apos;d like to book a new time.
            </StatusMessage>
          </div>
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm">
            <dt className="text-zinc-400">Customer:</dt>
            <dd className="font-medium">{customerName}</dd>
            <dt className="text-zinc-400">Email:</dt>
            <dd className="break-all font-medium">{customer.email ?? "—"}</dd>
            <dt className="text-zinc-400">Phone:</dt>
            <dd className="font-medium">
              {customer.phone ? formatPhone(customer.phone) : "—"}
            </dd>
            <dt className="text-zinc-400">Vehicle:</dt>
            <dd className="font-medium">{vehicle}</dd>
            <dt className="text-zinc-400">Date</dt>
            <dd className="font-medium">
              {shopDayFormat.format(new Date(booking.starts_at))}
            </dd>
            <dt className="text-zinc-400">Time</dt>
            <dd className="font-medium">
              {shopTimeFormat.format(new Date(booking.starts_at))}
            </dd>
          </dl>
        </>
      );
    }

    return (
      <>
        <div className="flex pt-4 gap-2">
          <Image
            src="/images/logo.webp"
            alt=""
            width={80}
            height={80}
            preload
            className="size-20 rounded-[26px] object-cover shadow-[0_0_0_1px_var(--color-chrome)] right-0"
          />
          <h1 className="my-auto mr-auto text-2xl font-bold">
            {customerName},{" "}
            <span className="block md:inline">
              {booking.status === "scheduled"
                ? `you're booked!`
                : booking.status === "in_progress"
                  ? "we're working on your car"
                  : "thanks for coming in!"}
            </span>
          </h1>
        </div>

        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm">
          <dt className="text-zinc-400">Date</dt>
          <dd className="font-medium">
            {shopDayFormat.format(new Date(booking.starts_at))}
          </dd>
          <dt className="text-zinc-400">Drop off</dt>
          <dd className="font-medium">
            {shopTimeFormat.format(new Date(booking.starts_at))}
          </dd>
          <dt className="text-zinc-400">Ready around</dt>
          <dd className="font-medium">
            {shopTimeFormat.format(new Date(booking.ends_at))}
          </dd>
          <LocationRow />
          <dt className="text-zinc-400">Vehicle</dt>
          <dd className="font-medium">{vehicle}</dd>

          <dt className="text-zinc-400">Film Type</dt>
          <dd className="font-medium">
            {filmType !== "Removal" ? filmLabels[filmType] : "Removal only"}
          </dd>
          <dt className="text-zinc-400">Total:</dt>
          <dd className="font-medium">{formatMoney(totalPrice ?? 0)}</dd>
        </dl>
        {booking.status === "scheduled" && (
          <>
            <p className="mt-4 text-zinc-400">
              If you have any questions or need to reschedule, feel free to call
              or text us at{" "}
              <a
                href="tel:+17075089273"
                className="text-red-400 underline hover:text-red-300"
              >
                707-508-9273
              </a>{" "}
              or DM us on{" "}
              <a
                href="https://www.instagram.com/herreratinting/"
                className="text-red-400 underline hover:text-red-300"
              >
                Instagram
              </a>{" "}
              . We look forward to enhancing your driving experience with our
              window tinting services. <br />
              <br />
              Payments can be made in cash or in any of the ways listed{" "}
              <a
                href={paymentPageUrl()}
                className="text-green-500 underline hover:text-green-400"
              >
                here
              </a>{" "}
              <br /> <br />- Herreratinting
            </p>
            <CancelBooking token={token} />
          </>
        )}
      </>
    );
  }

  if (isLinkExpired(link.expires_at)) {
    return (
      <StatusMessage title="This booking link has expired">
        Booking links are good for 14 days. Text us and we&apos;ll send you a
        new one.
      </StatusMessage>
    );
  }

  // Independent reads, so load them side by side.
  const [bookingsResult, closedResult] = await Promise.all([
    admin
      .from("bookings")
      .select(`starts_at, ends_at`)
      .in("status", ACTIVE_BOOKING_STATUSES) // a job in the shop still blocks its slot
      .gt("ends_at", new Date().toISOString())
      .overrideTypes<
        { starts_at: string; ends_at: string }[],
        { merge: false }
      >(),
    // Owner time off. Only the days the picker can show matter.
    admin
      .from("closed_days")
      .select("date")
      .gte("date", earliestBookableDate())
      .lte("date", latestBookableDate())
      .overrideTypes<{ date: string }[], { merge: false }>(),
  ]);

  const { data: bookingsInUTC, error: bookingsInUTCError } = bookingsResult;
  if (bookingsInUTCError)
    throw new Error(`Failed to load bookings: ${bookingsInUTCError.message}`);
  if (closedResult.error)
    throw new Error(
      `Failed to load closed days: ${closedResult.error.message}`,
    );

  // A plain array: DatePicker is a client component, so props must be serializable (no Set).
  const closedDays = (closedResult.data ?? []).map((row) => row.date);

  const bookingsByDate: BookingsByDate = {};
  (bookingsInUTC ?? []).forEach((b) => {
    const { date, minutes: start } = toShopTime(b.starts_at);
    const end = toShopTime(b.ends_at).minutes;
    bookingsByDate[date] ??= [];
    bookingsByDate[date].push({ start, end });
  });

  const vehicle = link.quote_links.quote_requests;
  const quote = link.quote_links.accepted_quote;
  const vehicleName = [
    vehicle.vehicle_year,
    formatProperNoun(vehicle.vehicle_make ?? ""),
    formatProperNoun(vehicle.vehicle_model ?? ""),
  ]
    .filter(Boolean)
    .join(" ");
  const duration = quote?.duration_minutes ?? null;

  // Without a duration there's no end time and no way to check conflicts, and the RPC
  // would refuse the booking anyway, so ask them to text instead of showing the picker.
  if (duration === null) {
    return (
      <StatusMessage title="We need to finish your quote first">
        Your quote is missing an appointment length. Text us and we&apos;ll get
        you scheduled.
      </StatusMessage>
    );
  }

  return (
    <div>
      <h1 className="mt-3 text-3xl mx-auto max-w-5xl">
        Pick a day for your appointment
      </h1>

      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-sm">
        {vehicleName && (
          <>
            <dt className="text-zinc-400">Vehicle</dt>
            <dd className="font-medium">{vehicleName}</dd>
          </>
        )}
        <dt className="text-zinc-400">Service</dt>
        <dd className="font-medium">
          {quote?.film_type
            ? `${filmLabels[quote.film_type]} tint`
            : "Tint removal"}
        </dd>
        <dt className="text-zinc-400">Takes about</dt>
        <dd className="font-medium">{formatMinutes(duration)}</dd>
        <LocationRow />
      </dl>
      <SaveLink expiresOn={shopDayFormat.format(new Date(link.expires_at))} />

      <div className="mt-8">
        <DatePicker
          token={token}
          durationMinutes={duration}
          bookings={bookingsByDate}
          closedDays={closedDays}
        />
      </div>
    </div>
  );
}

export default function BookAppointmentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-12 text-zinc-100">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-400">
        Herrera Tinting
      </p>
      <Suspense
        fallback={<p className="mt-4 text-zinc-400">Loading your booking...</p>}
      >
        <BookAppointment params={params} />
      </Suspense>
    </main>
  );
}
