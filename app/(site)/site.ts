// Shared facts for the marketing site, so the header, footer, sheets and pages can't drift apart.

// The three pages (were index.html, our-work.html, tint-law-faq.html).
export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/our-work", label: "Our Work" },
  { href: "/tint-law-faq", label: "Tint Law & FAQ" },
] as const;

export const CONTACT = {
  phoneDisplay: "707-508-9273",
  phoneHref: "tel:7075089273",
  email: "booking@herreratinting.com",
  instagramHandle: "@HerreraTinting",
  instagramUrl: "https://www.instagram.com/herreratinting/",
  city: "Rohnert Park, CA",
  address: "7818 Adrian Dr, Rohnert Park, CA 94928",
  // Opens Google Maps (app or web) on the shop's address, for directions.
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=7818+Adrian+Dr%2C+Rohnert+Park%2C+CA+94928",
  reviewUrl: "https://www.google.com/search?hl=en-US&gl=us&q=Herreratinting&ludocid=2102259694522036830&lsig=AB86z5WytZ4yJ9VtRNaKRwUqy8A0#lrd=0x853fca1494ea0ab5:0x1d2cba0dcd9b725e,3,,,,"
} as const;

export const HOURS = [
  { days: "Mon – Sat", time: "9:00am – 4:00pm" },
  { days: "Sunday", time: "Closed" },
] as const;

//alvaroh597@gmail.com