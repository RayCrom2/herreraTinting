"use server";
import { refresh } from "next/cache";
import { supabase } from "../../lib/supabase/admin";
import { hashToken, TOKEN } from "../../lib/quoteLinks";
import { BOOKING_DATE } from "../../lib/validation";
import { appointmentSlotsByDay, earliestBookableDate, latestBookableDate} from "../../lib/schedule";
import { customerFullName, notifyOwner, sendEmail, type BookingEmailDetails } from "../email";

export type BookState = { message: string | null };

// Public action: anyone can call it, so it trusts nothing from the page but the token.
export async function bookAppointment(_prevState: BookState, formData: FormData): Promise<BookState> {
  const token = String(formData.get("token") ?? "");
  const date = String(formData.get("date") ?? "");       // "YYYY-MM-DD"
  const minutes = Number(formData.get("minutes"));       // e.g. 540

  if (!TOKEN.test(token)) return { message: "This booking link isn't valid." };

  if (!BOOKING_DATE.test(date)) return { message: "Please pick a valid date." };
  // Parse as UTC midnight and read it back as UTC, so the server's own time zone can't shift the day.
  const day = new Date(`${date}T00:00:00Z`);
  // The regex lets "2026-02-31" through; JavaScript rolls it over to March 3, so it won't match the input.
  if (day.toISOString().slice(0, 10) !== date) return { message: "Please pick a valid date." };
  const weekday = day.getUTCDay(); // 0 = Sun … 6 = Sat, same order as appointmentSlotsByDay
  if (!appointmentSlotsByDay[weekday].includes(minutes)) return { message: "Please pick one of the available times." };
  
  if (date < earliestBookableDate()) return { message: "That day is too soon. Please pick a later date." };
  if (date > latestBookableDate()) return { message: "That day is too far in the future. Please pick a date within 30 days of the current date." };


  const { error } = await supabase.rpc("book_appointment", {
    p_booking_link_token_hash: hashToken(token),
    p_date: date,
    p_start_minutes: minutes,
  });

  if (error) {
    console.error("Failed to book appointment:", error);
    // P0001 is book_appointment's own `raise exception`: the link is invalid, expired or already used.
    if (error.code === "P0001") {
      return { message: "This booking link can't be used anymore. Text us if you need help." };
    }
    // 23P01 is the bookings exclude constraint: someone else just took an overlapping slot.
    // The whole call rolled back, so the link is still active and they can pick again.
    if (error.code === "23P01") {
      return { message: "Sorry, that time was just booked. Please pick another time." };
    }
    // 23514 is book_appointment's closing-time check: this job wouldn't finish by 7:00 PM.
    if (error.code === "23514") {
      return { message: "That time wouldn't leave enough time to finish before we close. Please pick an earlier time." };
    }
    // HT001 is book_appointment's closed-day check: ____
    // ____ (what happened to the link, can they pick again?)
    if (error.code === "HT001") {
      return { message: "Sorry, we're closed that day. Please pick another date." };
    }
    return { message: "Something went wrong. Please try again." };
  }

  refresh(); // re-renders the page, which now sees status = 'used' and shows "You're already booked"

  const {data: details, error: detailsError} = await supabase
    .from("booking_links")
    .select("bookings( starts_at, ends_at ), quote_links( quote_requests( first_name, last_name, email, phone, vehicle_make, vehicle_model, vehicle_year, confirmed_at ), quotes( removal_price_cents, film_type, quote_items( install_price_cents, section, removal )))")
    .eq("token_hash", hashToken(token))
    .maybeSingle<BookingEmailDetails>()

  // The booking is already saved, and refresh() swaps the form for the booked view (which shows
  // every detail), so a message here would never be seen. Email problems are only logged.
  if (detailsError || !details) {
    console.error(`Booking saved, but its details couldn't be read for the confirmation email (link ${hashToken(token)}):`, detailsError);
    return { message: null };
  }

  const request = details.quote_links.quote_requests

  // The owner hears about every booking, even one whose customer can't be emailed.
  const ownerSent = await notifyOwner({
    keyType: "owner_booking",
    customerName: customerFullName(request.first_name, request.last_name),
    booking: details,
  });
  if (!ownerSent) {
    console.error(`Owner booking notification failed for booking link ${hashToken(token)}; the booking itself is saved.`);
  }

  if (!request.email || !request.confirmed_at) {
    console.error(`Booking confirmation not emailed for booking link ${hashToken(token)}: no email address, or it hasn't been confirmed.`);
    return { message: null };
  }
  const sent = await sendEmail({recipient: request.email, recipientName: request.first_name,keyType: "booking_confirmation", booking: details})
  if (!sent) {
    // sendEmail already logged the Resend error itself; this line says which booking it was for.
    console.error(`Booking confirmation email failed for booking link ${hashToken(token)}; the booking itself is saved.`);
  }

  return { message: null };
}
