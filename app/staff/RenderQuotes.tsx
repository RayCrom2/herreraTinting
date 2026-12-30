"use client";

import Link from "next/link";
import type { Request } from "@/app/lib/quote";
import {
  filmLabels,
  sortSections,
  formatPhone,
  formatProperNoun,
  shopDateFormat,
  sectionLabels,
} from "@/app/lib/quote";
import { ACTIVE_BOOKING_STATUSES } from "@/app/lib/booking";
import { useState } from "react";

export default function RenderQuote({ requests }: { requests: Request[] }) {
  const filterOptions: string[] = [
    "all",
    "open (verified)",
    "open (not verified)",
    "open (all)",
    "sent",
    "accepted",
    "booked",
    // "expired",
    // "declined",
  ];
  const [selectedOption, setSelectedOption] = useState("open (verified)");
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isNonDescendingOrder, setIsNonDescendingOrder] =
    useState<boolean>(true);
  const [search, setSearch] = useState("");

  const byStatus =
    selectedOption === "all"
      ? requests
      : requests.filter((r) => {
          if (selectedOption.toLowerCase() === "open (verified)") {
            return r.replied_at === null && r.confirmed_at !== null;
          } else if (selectedOption.toLowerCase() === "open (not verified)") {
            return r.replied_at === null && r.confirmed_at === null;
          } else if (selectedOption.toLowerCase() === "open (all)") {
            return r.replied_at === null;
          } else if (selectedOption.toLowerCase() === "sent") {
            return r.replied_at !== null && r.confirmed_at !== null;
          } else if (selectedOption.toLowerCase() === "accepted") {
            return r.quotes.some((q) =>
              q.quote_links.some((l) => l.accepted_quote_id !== null),
            );
          } else if (selectedOption.toLowerCase() === "booked") {
            return r.quotes.some((q) =>
              q.quote_links.some((l) =>
                l.booking_links.some(
                  (b) =>
                    b.bookings !== null &&
                    ACTIVE_BOOKING_STATUSES.includes(b.bookings.status),
                ),
              ),
            );
          }
          return false;
        });

  // Match the search against name, email, phone, and vehicle, ignoring case.
  // Phone is listed both ways, so "7075089273" and "(707) 508" each find it.
  const query = search.trim().toLowerCase();
  const filtered = byStatus.filter((r) =>
    [
      r.first_name,
      r.last_name,
      r.email,
      r.phone,
      r.phone && formatPhone(r.phone),
      r.vehicle_type,
      r.vehicle_year,
      r.vehicle_make,
      r.vehicle_model,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );

  const displayedQuotes = isNonDescendingOrder
    ? filtered
    : filtered.toReversed();

  return (
    <div className="grid">
      <h1 className="text-2xl font-bold">
        {formatProperNoun(selectedOption)} Quotes
      </h1>
      <div className="flex flex-wrap gap-2 pb-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, phone, vehicle…"
          className="w-full md:mr-auto md:w-72 rounded border border-zinc-700 bg-transparent px-3 py-2 text-sm placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setIsNonDescendingOrder((prev) => !prev)}
          className={`w-26 rounded cursor-pointer border px-3 py-2 text-sm ml-auto ${isNonDescendingOrder ? "border-red-600 bg-red-600 text-white font-bold hover:border-red-500 hover:bg-red-500" : "border-zinc-500 text-zinc-200 hover:border-zinc-300 hover:bg-zinc-800"}`}
        >
          {isNonDescendingOrder ? "Oldest First" : "Newest First"}
        </button>

        {/* Filter dropdown: shows the current filter, click to pick another */}
        {/* Sized by its label (no fixed width), and labels never wrap, so the box stays one line tall. */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="flex w-full ml-auto items-center justify-between whitespace-nowrap rounded cursor-pointer border border-zinc-700 px-2 py-2 text-sm capitalize hover:bg-zinc-800"
          >
            {selectedOption}
            <span className="text-zinc-400 pl-1">{isOpen ? "▲" : "▼"}</span>
          </button>

          {isOpen && (
            // w-max: as wide as the longest option (at least the button's width); right-0 opens
            // it leftwards, since the dropdown sits at the right edge and would run off screen.
            <ul className="absolute right-0 z-10 mt-1 w-max min-w-full rounded border border-zinc-700 bg-zinc-900 text-sm">
              {filterOptions.map((option) => (
                <li key={option}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOption(option);
                      setIsOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left capitalize cursor-pointer hover:bg-zinc-800 whitespace-nowrap ${
                      selectedOption === option ? "text-red-500" : ""
                    }`}
                  >
                    {option}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="mt-1 flex gap-4 px-2 text-sm text-zinc-400 pb-2">
        {displayedQuotes.length} quote{displayedQuotes.length > 1 ? "s" : null},{" "}
        {isNonDescendingOrder ? "oldest" : "newest"} first
        {/* Column labels only make sense when the dates are columns (desktop) */}
        <span className="ml-auto hidden w-36 md:block">Date Requested:</span>
        <span className="hidden w-38 md:block pl-2">Date Quoted:</span>
        <span className="hidden w-32 md:block" />{" "}
        {/* the button-width spacer */}
      </p>

      <ul className="divide-y divide-zinc-800 border-y border-zinc-800">
        {displayedQuotes.map((r) => {
          const films = r.quotes.map((q) =>
            q.film_type ? filmLabels[q.film_type] : "Removal only",
          );
          // Every quote on a request has the same windows, so read them from the first.
          const sections = sortSections(
            r.quotes[0]?.quote_items.map((i) => i.section) ?? [],
          );

          return (
            <li
              key={r.id}
              className="flex flex-wrap items-center gap-x-5 gap-y-3 px-2 py-4 md:flex-nowrap"
            >
              <div className="min-w-0 basis-full md:basis-auto md:flex-1">
                <p>
                  <span className="font-semibold">
                    {r.first_name} {r.last_name}
                  </span>
                  {r.email && (
                    <span className="wrap-break-word text-sm text-zinc-400">
                      {" "}
                      · <span className="text-red-400">{r.email}</span>
                    </span>
                  )}
                  {r.phone && (
                    <span className="whitespace-nowrap text-sm text-zinc-400">
                      {" "}
                      · {formatPhone(r.phone)}
                    </span>
                  )}
                </p>
                <p className="text-sm text-zinc-300">
                  {r.vehicle_year} {formatProperNoun(r.vehicle_make)}{" "}
                  {formatProperNoun(r.vehicle_model)} · {films.join(" & ")}
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                  {sections.map((s) => sectionLabels[s]).join(", ")}
                </p>
                {/* On mobile the date columns are hidden, so show them inline */}
                <p className="mt-1 text-xs text-zinc-500 md:hidden">
                  Requested {shopDateFormat.format(new Date(r.created_at))}
                  {r.replied_at &&
                    ` · Quoted ${shopDateFormat.format(new Date(r.replied_at))}`}
                </p>
              </div>
              <span className="hidden w-36 shrink-0 text-sm text-zinc-400 md:block">
                {shopDateFormat.format(new Date(r.created_at))}
              </span>
              <span className="hidden w-36 shrink-0 text-sm text-zinc-400 text-center pr-10 md:block">
                {r.replied_at
                  ? shopDateFormat.format(new Date(r.replied_at))
                  : "-"}
              </span>
              <Link
                href={`/staff/quotes/${r.id}`}
                className={`w-full md:w-32 shrink-0 text-center rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                  r.replied_at
                    ? "border-zinc-500 text-zinc-200 hover:border-zinc-300 hover:bg-zinc-800"
                    : "border-red-600 bg-red-600 text-white hover:border-red-500 hover:bg-red-500"
                }`}
              >
                {r.replied_at ? "View quote" : "Price Quote"}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
