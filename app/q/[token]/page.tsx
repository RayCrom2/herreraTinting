import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { supabase as admin } from "../../lib/supabase/admin";
import {
  filmDescriptions,
  filmLabels,
  formatMinutes,
  formatMoney,
  sortByFilm,
  formatProperNoun,
  customerLineItems,
  quoteTotalCents,
} from "../../lib/quote";
import { hashToken, isLinkExpired, TOKEN } from "../../lib/quoteLinks";
import RespondButton from "./RespondButton";

export const metadata: Metadata = {
  title: "Your Herrera Tinting Quote",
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
    <>
      <h1 className="mt-3 text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-zinc-400">{children}</p>
    </>
  );
}

async function CustomerQuote({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!TOKEN.test(token)) notFound();

  // Customers aren't logged in, so this reads with the secret key. Select only what the customer
  // may see: totals and per-window prices for each film, and staff_note, which staff write
  // for the customer ("Note To Customer" on the pricing form).
  // quote_links!inner + the token_hash filter returns only the request this link belongs to.
  const { data: request, error } = await admin
    .from("quote_requests")
    .select(
      `
      first_name, vehicle_year, vehicle_make, vehicle_model,
      quotes (
        id, film_type, removal_price_cents, duration_minutes, staff_note,
        quote_items ( section, install_price_cents )
      ),
      quote_links!inner ( status, expires_at, accepted_quote_id )
    `,
    )
    .eq("quote_links.token_hash", hashToken(token))
    .maybeSingle();

  if (error) throw new Error(`Failed to load quote link: ${error.message}`);
  const link = request?.quote_links[0];
  // Unknown and revoked links look the same, so the page doesn't reveal which links once existed.
  if (!request || !link || link.status === "revoked") notFound();

  await connection(); // the expiry check reads the current time, so it must run per request
  const quotes = sortByFilm(request.quotes);
  // One note per request, saved onto every quote, so any quote's copy will do.
  const staffNote = request.quotes[0]?.staff_note?.trim();

  if (link.status === "active" && isLinkExpired(link.expires_at)) {
    return (
      <StatusMessage title="This quote link has expired">
        Quotes are good for 14 days. Text us and we&apos;ll send you an updated
        one.
      </StatusMessage>
    );
  }

  return (
    <>
      <h1 className="mt-3 text-3xl mx-auto max-w-5xl">
        Hi {request.first_name}, here&apos;s your quote for your{" "}
        <span className="mt-2 text-zinc-400 font-bold">
          {request.vehicle_year} {formatProperNoun(request.vehicle_make)}{" "}
          {formatProperNoun(request.vehicle_model)}
        </span>
      </h1>

      {link.status === "accepted" && (
        <p className="mt-6 rounded-lg border border-emerald-700 bg-emerald-950/40 px-4 py-3 text-emerald-300">
          Thanks! We&apos;ll email you shortly to schedule your appointment.
        </p>
      )}

      {staffNote && (
        <div className="mt-6 rounded-xl border border-zinc-800 border-l-4 border-l-red-600 bg-zinc-950 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-400">
            A note from us
          </p>
          {/* pre-line keeps the line breaks staff typed; React escapes the text itself. */}
          <p className="mt-1 whitespace-pre-line text-zinc-200">{staffNote}</p>
        </div>
      )}

      <ul className="mt-8 space-y-4">
        {quotes.map((quote) => {
          const chosen = link.accepted_quote_id === quote.id;
          const name = quote.film_type
            ? filmLabels[quote.film_type]
            : "Tint removal";
          const displayedItems = customerLineItems(quote.quote_items);

          return (
            <li
              key={quote.id}
              className={`rounded-xl border bg-zinc-950 p-5 ${chosen ? "border-emerald-600" : "border-zinc-800"}`}
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-xl font-bold">{name}</h2>
                <span className="text-2xl font-bold tabular-nums">
                  {formatMoney(quoteTotalCents(quote))}
                </span>
              </div>
              {quote.film_type && (
                <p className="mt-1 text-sm text-zinc-400">
                  {filmDescriptions[quote.film_type]}
                </p>
              )}
              <p className="mt-3 text-sm text-zinc-300">
                About {formatMinutes(quote.duration_minutes)} in the shop
              </p>
              <ul className="mt-4 space-y-1 border-t border-zinc-800 pt-3 text-sm text-zinc-300">
                {displayedItems.map((item) => (
                  <li key={item.label} className="flex justify-between gap-4">
                    {/* min-w-0 lets long text wrap in its own column; shrink-0 keeps prices on one line */}
                    <div className="min-w-0">
                      <span>{item.label}</span>
                      {item.detail && (
                        <p className="text-xs text-zinc-500">{item.detail}</p>
                      )}
                    </div>
                    <span className="shrink-0 text-right tabular-nums">
                      {formatMoney(item.install_price_cents)}
                    </span>
                  </li>
                ))}
              </ul>
              {/* A removal-only quote's total is already all removal, so the subtotal would repeat it. */}
              {quote.film_type && quote.removal_price_cents > 0 && (
                <p className="mt-2 flex justify-between gap-4 text-sm text-zinc-300">
                  <span>Removal</span>
                  <span className="tabular-nums">
                    {formatMoney(quote.removal_price_cents)}
                  </span>
                </p>
              )}
              {chosen && (
                <p className="mt-3 text-sm font-semibold text-emerald-400">
                  ✓ You chose this option
                </p>
              )}
              {link.status === "active" && (
                <div className="mt-4">
                  <RespondButton
                    token={token}
                    response="accept"
                    quoteId={quote.id}
                    label="Choose this option"
                    confirmText={`Choose ${name} for ${formatMoney(quoteTotalCents(quote))}?`}
                    className="w-full rounded-full bg-red-600 px-6 py-3 font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-60"
                    // In the pop-up: accepting is the green go-ahead, backing out is red.
                    confirmLabel="Accept quote"
                    backLabel="Back to quote"
                    confirmClassName="w-full rounded-full border border-green-500/70 bg-green-500/10 px-5 py-3 font-semibold text-green-400 transition-colors hover:border-green-400 hover:bg-green-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-400 disabled:cursor-not-allowed disabled:opacity-40"
                    backClassName="w-full rounded-full border border-red-500/60 bg-red-500/10 px-5 py-3 font-semibold text-red-400 transition-colors hover:border-red-400 hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {link.status === "active" && (
        <div className="mt-6 text-center">
          <RespondButton
            token={token}
            response="decline"
            label="No thanks, decline this quote"
            confirmText="Decline this quote?"
            className="text-sm text-zinc-400 underline hover:text-zinc-200 disabled:opacity-60"
            // In the pop-up: declining is red, going back to the quote is the safe green.
            confirmLabel="Yes, decline"
            backLabel="Back to quote"
            confirmClassName="w-full rounded-full border border-red-500/60 bg-red-500/10 px-5 py-3 font-semibold text-red-400 transition-colors hover:border-red-400 hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-40"
            backClassName="w-full rounded-full border border-green-500/70 bg-green-500/10 px-5 py-3 font-semibold text-green-400 transition-colors hover:border-green-400 hover:bg-green-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-400 disabled:cursor-not-allowed disabled:opacity-40"
          />
        </div>
      )}

      {link.status === "declined" && (
        <p className="mt-6 text-zinc-400">
          You declined this quote. Text us anytime if you change your mind.
        </p>
      )}
    </>
  );
}

export default function CustomerQuotePage({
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
        fallback={<p className="mt-4 text-zinc-400">Loading your quote...</p>}
      >
        <CustomerQuote params={params} />
      </Suspense>
    </main>
  );
}
