import QuoteForm from "@/app/components/QuoteForm";
import { inter } from "./fonts";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { SheetProvider } from "./components/Sheets";

// Wraps the three marketing pages (the (site) group; the parentheses keep it out of the URL).
// The root layout still owns <html> and <body>; this sets the site's font, colours and
// chrome, so /staff and /book keep their own look.
// pt-12 clears the fixed 48px header (styles.css body padding-top).
// Base type from styles.css body: 17px, line-height 1.47, slightly tight letter-spacing.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${inter.variable} flex flex-1 flex-col bg-page pt-12 font-site text-[17px] leading-[1.47] tracking-[-0.022em] text-fg antialiased [color-scheme:dark]`}
    >
      {/* The real quote form (saves to Supabase) goes in the quote sheet. */}
      <SheetProvider quoteForm={<QuoteForm />}>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </SheetProvider>
      {/* No <RevealOnScroll /> here: each page renders its own (see RevealOnScroll.tsx). */}
    </div>
  );
}
