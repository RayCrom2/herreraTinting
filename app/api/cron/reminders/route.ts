import { supabase } from "@/app/lib/supabase/admin";
import { addDaysToDateString, shopTimeToIso, shopToday, toShopTime } from "@/app/lib/schedule";
import { sendEmail, type BookingEmailDetails } from "@/app/actions/email";
import { CONTACT } from "@/app/(site)/site";

const REMINDER_HOUR = 8 * 60; // 8:00 AM, in minutes after midnight like SHOP_OPEN
const REMINDER_HOUR_END = 19 * 60;

// One row of the reminder queries below.
type DueBooking = {
  id: string;
  starts_at: string;
  ends_at: string;
  booking_links: { quote_links: BookingEmailDetails["quote_links"] };
};

async function dayBeforeReminder() {
  const now = toShopTime(new Date().toISOString());
  if (now.minutes < REMINDER_HOUR || now.minutes > REMINDER_HOUR_END) return { sent: 0 };
  const tomorrow = addDaysToDateString(shopToday(), 1);
  const windowStart = shopTimeToIso(tomorrow, 0);
  // The next midnight, paired with .lt below: one day's window ends exactly where the next begins.
  const windowEnd = shopTimeToIso(addDaysToDateString(tomorrow, 1), 0);

  const { data, error } = await supabase
    .from("bookings")
    // Same nested fields as bookAppointment's query, so each row fits BookingEmailDetails.
    .select("id, starts_at, ends_at, booking_links( quote_links( quote_requests( first_name, email, vehicle_make, vehicle_model, vehicle_year, confirmed_at ), quotes( removal_price_cents, film_type, quote_items( install_price_cents, section, removal ))))")
    .eq("status", "scheduled")
    .is("reminder_day_before_sent_at", null)
    .gte("starts_at", windowStart)
    .lt("starts_at", windowEnd)
    .overrideTypes<DueBooking[], { merge: false }>();

  if (error) {
    console.error("[reminders] Couldn't read bookings due the day-before reminder:", error);
    return { sent: 0, error: "query failed" };
  }

  let sent = 0;
  for (const booking of data) {
    const request = booking.booking_links.quote_links.quote_requests;
    // Same rule as the booking confirmation: only verified addresses. Not marked as sent,
    // so it's looked at again each run until the window closes at midnight.
    if (!request.email || !request.confirmed_at) continue;

    const ok = await sendEmail({
      recipient: request.email,
      recipientName: request.first_name,
      keyType: "reminder_day_before",
      // Repackaged into the shape sendEmail expects (bookAppointment's query starts from booking_links).
      booking: {
        bookings: { starts_at: booking.starts_at, ends_at: booking.ends_at },
        quote_links: booking.booking_links.quote_links,
      },
    });
    // sendEmail already logged why; left unmarked, so the next run tries again.
    if (!ok) continue;

    // Marked right after its own send, so a run that stops partway never sends twice.
    const { error: markError } = await supabase
      .from("bookings")
      .update({ reminder_day_before_sent_at: new Date().toISOString() })
      .eq("id", booking.id);
    if (markError) {
      // The email went out but isn't recorded: the next run will send it again.
      console.error(`[reminders] Day-before reminder sent for booking ${booking.id}, but marking it failed:`, markError);
    }
    sent++;
  }

  return { dueDayBefore: data.length, sent, windowStart, windowEnd, now };
}

async function hourBeforeReminder() {
  const windowStart = new Date().toISOString();
  const windowEnd = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("bookings")
    // Same nested fields as bookAppointment's query, so each row fits BookingEmailDetails.
    .select("id, starts_at, ends_at, booking_links( quote_links( quote_requests( first_name, email, vehicle_make, vehicle_model, vehicle_year, confirmed_at ), quotes( removal_price_cents, film_type, quote_items( install_price_cents, section, removal ))))")
    .eq("status", "scheduled")
    .is("reminder_hour_before_sent_at", null)
    .gte("starts_at", windowStart)
    .lt("starts_at", windowEnd)
    .overrideTypes<DueBooking[], { merge: false }>();

  if (error) {
    console.error("[reminders] Couldn't read bookings due the hour-before reminder:", error);
    return { sent: 0, error: "query failed" };
  }

  let sent = 0;
  for (const booking of data) {
    const request = booking.booking_links.quote_links.quote_requests;
    // Same rule as the booking confirmation: only verified addresses. Not marked as sent,
    // so it's looked at again each run until the appointment starts and it leaves the window.
    if (!request.email || !request.confirmed_at) continue;

    const ok = await sendEmail({
      recipient: request.email,
      recipientName: request.first_name,
      keyType: "reminder_hour_before",
      // Repackaged into the shape sendEmail expects (bookAppointment's query starts from booking_links).
      booking: {
        bookings: { starts_at: booking.starts_at, ends_at: booking.ends_at },
        quote_links: booking.booking_links.quote_links,
      },
    });
    // sendEmail already logged why; left unmarked, so the next run tries again.
    if (!ok) continue;

    // Marked right after its own send, so a run that stops partway never sends twice.
    const { error: markError } = await supabase
      .from("bookings")
      .update({ reminder_hour_before_sent_at: new Date().toISOString() })
      .eq("id", booking.id);
    if (markError) {
      // The email went out but isn't recorded: the next run will send it again.
      console.error(`[reminders] Hour-before reminder sent for booking ${booking.id}, but marking it failed:`, markError);
    }
    sent++;
  }

  return { dueHourBefore: data.length, sent, windowStart, windowEnd };
}

async function weekAfterReminder() {
  const now = toShopTime(new Date().toISOString());
  if (now.minutes < REMINDER_HOUR || now.minutes > REMINDER_HOUR_END) return { sent: 0 };
  const windowStart = shopTimeToIso(addDaysToDateString(now.date, -30), 0);
  const windowEnd = shopTimeToIso(addDaysToDateString(now.date, -7), now.minutes);

  const { data, error } = await supabase
    .from("bookings")
    // Same nested fields as bookAppointment's query, so each row fits BookingEmailDetails.
    .select("id, starts_at, ends_at, booking_links( quote_links( quote_requests( first_name, email, vehicle_make, vehicle_model, vehicle_year, confirmed_at ), quotes( removal_price_cents, film_type, quote_items( install_price_cents, section, removal ))))")
    .in("status", ["scheduled", "in_progress", "completed"])
    .is("review_request_sent_at", null)
    .gte("ends_at", windowStart)
    .lt("ends_at", windowEnd)
    .overrideTypes<DueBooking[], { merge: false }>();

  if (error) {
    console.error("[reminders] Couldn't read bookings due the week-after review request:", error);
    return { sent: 0, error: "query failed" };
  }

  let sent = 0;
  for (const booking of data) {
    const request = booking.booking_links.quote_links.quote_requests;
    // Same rule as the booking confirmation: only verified addresses. Not marked as sent,
    // so it's looked at again each run until it's more than 30 days old and leaves the window.
    if (!request.email || !request.confirmed_at) continue;

    const ok = await sendEmail({
      recipient: request.email,
      recipientName: request.first_name,
      keyType: "review_request",
      link: CONTACT.reviewUrl,
    });
    // sendEmail already logged why; left unmarked, so the next run tries again.
    if (!ok) continue;

    // Marked right after its own send, so a run that stops partway never sends twice.
    const { error: markError } = await supabase
      .from("bookings")
      .update({ review_request_sent_at: new Date().toISOString() })
      .eq("id", booking.id);
    if (markError) {
      // The email went out but isn't recorded: the next run will send it again.
      console.error(`[reminders] Review request sent for booking ${booking.id}, but marking it failed:`, markError);
    }
    sent++;
  }

  return { dueWeekAfter: data.length, sent, windowStart, windowEnd, now };
}

export async function GET(request: Request) {
  // The Doorman: only the Alarm Clock knows the secret.
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const dayBefore = await dayBeforeReminder();
  const hourBefore = await hourBeforeReminder();
  const weekAfter = await weekAfterReminder();

  return Response.json({ dayBefore, hourBefore, weekAfter });
}
