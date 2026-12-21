"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, CalendarIcon, AlarmClockIcon } from "./NavIcons";

const links = [
  { href: "/staff/bookings", label: "Calendar", Icon: CalendarIcon },
  { href: "/staff", label: "Quotes", Icon: HomeIcon },
  { href: "/staff/time-off", label: "Time Off", Icon: AlarmClockIcon },
];

// Quotes lives at /staff and /staff/quotes/..., so it can't match on prefix alone:
// every staff page starts with /staff.
function isActive(href: string, pathname: string) {
  if (href === "/staff") {
    return pathname === "/staff" || pathname.startsWith("/staff/quotes");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Phones: fixed bottom tab bar with icons. md and up: inline links with icon + label.
// pathname is null in the Suspense fallback, so nothing shows as active until it's known.
export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-3 divide-x divide-zinc-800 border-t border-zinc-700 bg-black md:static md:flex md:h-auto md:items-center md:gap-1 md:divide-x-0 md:border-t-0 md:bg-transparent">
      {links.map(({ href, label, Icon }) => {
        const active = pathname !== null && isActive(href, pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center justify-center gap-2 text-sm font-medium transition-colors md:rounded-md md:px-3 md:py-1.5 ${
              active
                ? "text-red-500 md:bg-zinc-800 md:text-white"
                : "text-zinc-300 hover:text-red-400 md:text-zinc-400 md:hover:bg-zinc-900 md:hover:text-white"
            }`}
          >
            <Icon className="h-6 w-6 md:h-4 md:w-4" />
            <span className="max-md:sr-only">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function StaffNav() {
  return <NavLinks pathname={usePathname()} />;
}
