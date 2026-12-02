import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "../lib/dal";
import { logout } from "../actions/auth";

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
        <div className="flex items-center gap-6">
          <Link href="/staff" className="font-semibold hover:text-red-400">
            Herrera Tinting · Staff
          </Link>
          <span>※</span>
          <Link
            href="/staff/bookings"
            className="font-semibold hover:text-red-400"
          >
            Booking Calendar
          </Link>
          <span>※</span>
          <Link
            href="/staff/time-off"
            className="font-semibold hover:text-red-400"
          >
            Time Off
          </Link>
          {/* <nav className="flex gap-4 text-sm text-zinc-400">
            <Link href="/staff" className="hover:text-zinc-100">
              Open quotes
            </Link>
            <Link href="/staff/sent" className="hover:text-zinc-100">
              Sent quotes
            </Link>
          </nav> */}
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Suspense fallback={null}>
            <StaffEmail />
          </Suspense>
          <form action={logout}>
            <button
              type="submit"
              className="text-red-400 hover:underline cursor-pointer "
            >
              Log out
            </button>
          </form>
        </div>
      </header>
      {/* No max-w here: each page sets its own width (bookings is wider than the quote pages). */}
      <main className="px-4 py-8">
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
