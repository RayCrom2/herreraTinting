import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireStaff } from "../../../lib/dal";
import {
  shopDateFormat,
  sortByFilm,
  sortBySection,
  type PricingQuote,
  formatPhone,
  formatProperNoun,
} from "../../../lib/quote";
import PricingForm from "./PricingForm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function QuoteRequestPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  return (
    <>
      <Suspense
        fallback={
          <p className="mt-4 text-zinc-400 mx-auto max-w-5xl">
            Loading quote...
          </p>
        }
      >
        <QuoteRequestDetail params={params} />
      </Suspense>
    </>
  );
}

async function QuoteRequestDetail({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const { requestId } = await params;
  // Postgres rejects malformed UUIDs with an error, so treat them as "not found" up front.
  if (!UUID.test(requestId)) notFound();

  // Database retrieval
  const { supabase } = await requireStaff();
  const [{ data: request, error }, { data: prices, error: pricesError }] =
    await Promise.all([
      supabase
        .from("quote_requests")
        .select(
          `
          id, created_at, first_name, last_name, email, phone,
          vehicle_type, vehicle_year, vehicle_make, vehicle_model, removal_request, old_tint_condition, comment, replied_at,
          quotes ( id, film_type, removal_price_cents, duration_minutes, staff_note, quote_items ( id, section, install, removal, install_price_cents ) ),
          quote_links ( status, booking_links ( status ) )
          
        `,
        )
        .eq("id", requestId)
        .order("created_at", {
          referencedTable: "quote_links",
          ascending: false,
        })
        .limit(1, { referencedTable: "quote_links" })
        .order("created_at", {
          referencedTable: "quote_links.booking_links",
          ascending: false,
        })
        .limit(1, { referencedTable: "quote_links.booking_links" })
        .maybeSingle(),
      supabase
        .from("prices")
        .select(`vehicle_type, film_type, section, install_price_cents`),
    ]);
  if (error) throw new Error(`Failed to load quote request: ${error.message}`);
  if (!request) notFound();

  if (pricesError)
    throw new Error(`Failed to load prices: ${pricesError.message}`);
  if (!prices) notFound();


  const quotes: PricingQuote[] = sortByFilm(request.quotes).map((quote) => ({
    id: quote.id,
    film_type: quote.film_type,
    removal_price_cents: quote.removal_price_cents,
    duration_minutes: quote.duration_minutes,
    items: sortBySection(quote.quote_items),
  }));
  /* ex:
[
  {
    id: "uuid-1",
    film_type: "c2-carbon",
    items: [
      { id: "uuid-a", section: "sunstrip", install: true, removal: false,
        install_price_cents: 4000, removal_price_cents: null, duration_minutes: 20 },
      { id: "uuid-b", section: "front-sides", install: true, removal: true,
        install_price_cents: null, removal_price_cents: 5000, duration_minutes: 45 },
    ],
  },
  {
    id: "uuid-2",
    film_type: "pronano-ceramic",
    items: [ ...same sections, its own install prices... ],
  },
]
*/
  const locked = request.replied_at !== null;
  const latestQuoteLink = request.quote_links[0];
  const customerResponded =
    latestQuoteLink?.status === "accepted" ||
    latestQuoteLink?.status === "declined";
  const latestBookingLink = latestQuoteLink?.booking_links[0];
  const customerScheduled = latestBookingLink?.status === "used";
  const vehicleType = request.vehicle_type ?? null;
  console.log(vehicleType ?? "none");
  // One note for the whole request; it's saved onto every quote, so any quote's copy will do.
  const staffNote = request.quotes[0]?.staff_note ?? "";

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mt-4">
        <div className="flex items-center relative">
          <h1 className="text-3xl font-bold">
            {request.vehicle_year} {formatProperNoun(request.vehicle_make)}{" "}
            {formatProperNoun(request.vehicle_model)}
          </h1>
        </div>

        <p className="mt-2 text-zinc-300">
          {request.first_name} {request.last_name}
          {request.email && (
            <>
              {" · "}
              <a
                href={`mailto:${request.email}`}
                className="break-all text-red-400 hover:underline"
              >
                {request.email}
              </a>
            </>
          )}
          {request.phone && (
            <>
              {" · "}
              <a
                href={`tel:${request.phone}`}
                className="whitespace-nowrap text-red-400 hover:underline"
              >
                {formatPhone(request.phone)}
              </a>
            </>
          )}
        </p>
        <div>
          <div className="flex mt-1 relative h-12">
            <p className="text-sm text-zinc-400">
              Received {shopDateFormat.format(new Date(request.created_at))}
            </p>
          </div>

          {request.comment && (
            <blockquote className="whitespace-pre-line wrap-break-word mt-4 border-l-2 border-zinc-700 pl-3 text-zinc-300 pr-30">
              {request.comment}
            </blockquote>
          )}
          {locked && (
            <p className="mt-4 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-300">
              Sent {shopDateFormat.format(new Date(request.replied_at))}. Prices
              are locked.
            </p>
          )}
        </div>
      </header>

      <PricingForm
        requestId={request.id}
        quotes={quotes}
        locked={locked}
        customerResponded={customerResponded}
        customerScheduled={customerScheduled}
        customer={{
          firstName: request.first_name,
          email: request.email,
          phone: request.phone,
        }}
        vehicleType={vehicleType}
        prices={prices}
        currentCondition={request.old_tint_condition}
        staffNote={staffNote}
      />
    </div>
  );
}
