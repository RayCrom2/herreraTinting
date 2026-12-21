import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "../lib/dal";
import { logout } from "../actions/auth";
import StaffNav, { NavLinks } from "./StaffNav";

// Reads the session, so it streams in at request time inside <Suspense>.
// Only on wide screens (lg): at md the logo, links and log out already fill the row.
async function StaffEmail() {
  const { email } = await requireStaff();
  return (
    <span className="hidden max-w-56 truncate text-zinc-500 lg:inline">
      {email}
    </span>
  );
}

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen text-zinc-100">
      <header className="flex items-center gap-6 border-b border-zinc-800 px-4 py-3">
        <Link
          href="/staff"
          className="flex shrink-0 items-center gap-2.5 font-semibold"
        >
          <Image
            src="/images/logo.webp"
            alt=""
            width={28}
            height={28}
            className="size-7 rounded-md object-cover"
          />
          <span>
            Herrera Tinting{" "}
            <span className="font-normal text-zinc-500">Staff</span>
          </span>
        </Link>

        {/* usePathname suspends on pages with an unknown dynamic param (a quote's id),
            so the fallback shows the same links with none marked active. */}
        <Suspense fallback={<NavLinks pathname={null} />}>
          <StaffNav />
        </Suspense>

        <div className="ml-auto flex items-center gap-4 text-sm">
          <Suspense fallback={null}>
            <StaffEmail />
          </Suspense>
          <form action={logout}>
            <button
              type="submit"
              className="cursor-pointer rounded-md border border-zinc-700 px-3 py-1.5 text-zinc-300 transition-colors hover:border-red-500 hover:text-red-400"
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
