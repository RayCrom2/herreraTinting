import { Suspense } from "react";
import { requireStaff } from "../lib/dal";
import RenderQuote from "./RenderQuotes";

// Static shell renders instantly; anything reading the session or database streams in behind <Suspense>.
export default function OpenQuotesPage() {
  // Each staff page sets its own width (the layout's <main> doesn't), so the
  // loading message, empty state and list all share this one.
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense
        fallback={<p className="mt-4 text-zinc-400">Loading quotes...</p>}
      >
        <OpenQuotesList />
      </Suspense>
    </div>
  );
}

async function OpenQuotesList() {
  const { supabase } = await requireStaff();

  const { data: requests, error } = await supabase
    .from("quote_requests")
    .select(
      `
      id, created_at, first_name, last_name, email, vehicle_type,
      vehicle_year, vehicle_make, vehicle_model, removal_request, replied_at, confirmed_at,
      quotes ( film_type, quote_items ( section ) )
    `,
    )
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Failed to load quote requests: ${error.message}`);

  if (requests.length === 0) {
    return (
      <p className="mt-4 text-zinc-400">
        No open requests. You&apos;re all caught up.
      </p>
    );
  }

  return <RenderQuote requests={requests} />;
}
