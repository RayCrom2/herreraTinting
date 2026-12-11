import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "../lib/dal";
import { logout } from "../actions/auth";
import { HomeIcon, CalendarIcon, AlarmClockIcon } from "./NavIcons";

// Reads the session, so it streams in at request time inside <Suspense>.
async function StaffEmail() {
  const { email } = await requireStaff();
  return <span className="hidden text-zinc-400 md:inline">{email}</span>;
}

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen text-zinc-100">
      <header className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <nav className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-3 divide-x divide-zinc-800 border-t border-zinc-300 bg-black py-4 md:static md:flex md:h-auto md:items-center md:gap-6 md:divide-x-0 md:border-t-0 md:bg-transparent md:py-0">
          <Link
            href="/staff/bookings"
            className="font-semibold hover:text-red-400 max-md:flex max-md:justify-center"
          >
            <CalendarIcon className="h-6 w-6 md:hidden" />
            <span className="max-md:hidden">Calendar</span>
          </Link>

          <span className="max-md:hidden">※</span>
          <Link
            href="/staff"
            className="font-semibold hover:text-red-400 max-md:flex max-md:justify-center"
          >
            <HomeIcon className="h-6 w-6 md:hidden" />
            <span className="max-md:hidden">Quotes</span>
          </Link>

          <span className="max-md:hidden">※</span>
          <Link
            href="/staff/time-off"
            className="font-semibold hover:text-red-400 max-md:flex max-md:justify-center"
          >
            <AlarmClockIcon className="h-6 w-6 md:hidden" />
            <span className="max-md:hidden">Time Off</span>
          </Link>
        </nav>

        <div className="flex items-center gap-4 text-sm ml-auto">
          <Suspense fallback={null}>
            <StaffEmail />
          </Suspense>
          <form action={logout}>
            <button
              type="submit"
              className="text-red-400 hover:underline cursor-pointer"
            >
              Log out
            </button>
          </form>
        </div>
      </header>
      {/* No max-w here: each page sets its own width (bookings is wider than the quote pages). */}
      <main className="px-4 py-8 max-md:pb-24">
        <Suspense
          fallback={
            <p className="mx-auto max-w-5xl text-zinc-400">Loading...</p>
          }
        >
          {children}
        </Suspense>
      </main>
    </div>
  );
}
