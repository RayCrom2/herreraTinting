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
  email: "Herreratinting707@gmail.com",
  instagramHandle: "@HerreraTinting",
  instagramUrl: "https://www.instagram.com/herreratinting/",
  city: "Rohnert Park, CA",
} as const;

export const HOURS = [
  { days: "Mon – Sat", time: "9:00am – 4:00pm" },
  { days: "Sunday", time: "Closed" },
] as const;
