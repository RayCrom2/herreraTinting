export const BOOKING_DATE = /^\d{4}-\d{2}-\d{2}$/;
const YEAR_MONTH = /^\d{4}-\d{2}$/;

// A US phone number however it was typed ("(707) 508-9273", "+1 707.508.9273") -> its 10
// digits, "7075089273", which is how quote_requests.phone stores it. Not a phone number -> null.
export function parsePhone(input: string): string | null {
  if (!/^[\d\s().+-]+$/.test(input)) return null; // letters, extensions, etc.
  const digits = input.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, ""); // drop the country code
  // Area code and exchange can't start with 0 or 1.
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? digits : null;
}

// "YYYY-MM-DD" that is a real calendar day. The regex lets "2026-02-31" through;
// JavaScript rolls it over to March 3, so the round trip won't match the input.
export function isValidDateString(input: string): boolean {
  if (!BOOKING_DATE.test(input)) return false;
  const day = new Date(`${input}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === input;
}

// "YYYY-MM" with a real month (01–12) in a sane year range for the shop's calendar.
export function isValidYearAndMonth(input: string): boolean {
  if (!YEAR_MONTH.test(input)) return false;
  const year = Number(input.slice(0, 4));
  if (year < 2025 || year > 2150) return false;
  return isValidDateString(`${input}-01`); // rejects month 00 and 13+
}
