import { Inter } from "next/font/google";

// The new site uses Apple's system font first (see --font-site in globals.css); Inter is the
// fallback for Windows and Android. Variable font, so no weight list. Apply inter.variable on
// the site layout's wrapper so the staff pages keep their own font.
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});
