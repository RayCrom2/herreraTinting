import type { Metadata } from "next";
import RevealOnScroll from "../components/RevealOnScroll";
import { QuoteButton } from "../components/Sheets";
import { Container, PageHead, SectionHead } from "../components/ui";

// Was tint-law-faq.html.
export const metadata: Metadata = {
  title: "Tint Law & FAQ | Herrera Tinting",
  description: "California window tint limits and answers to common window tint questions.",
};

const LAWS = [
  { mark: 'Top 4"', title: "Windshield", text: "Non-reflective tint is allowed on the top 4 inches." },
  { mark: "70%+", title: "Front side windows", text: "Must let in more than 70% of light." },
  { mark: "Any", title: "Rear side windows", text: "No specific darkness limit. If the rear window is tinted, dual side mirrors are required." },
  { mark: "✕", title: "Restricted colors", text: "Red, amber, and yellow tints are not permitted." },
  { mark: "Rx", title: "Medical exemptions", text: "Allowed with a certificate from a dermatologist, ophthalmologist, or optometrist." },
];

const link = "cursor-pointer text-brand-hi hover:underline";

const FAQS: { q: string; a: React.ReactNode }[] = [
  {
    q: "What's the difference between carbon and ceramic?",
    a: "Carbon film blocks heat and UV with carbon particles. It's cost-effective and won't interfere with signals. Ceramic film uses non-metallic ceramic particles for the best heat rejection, UV protection, and thermal insulation. Choose ceramic for peak performance and carbon for a balance of performance and price.",
  },
  {
    q: "How do I get a quote or appointment?",
    a: (
      <>
        Fill out the <QuoteButton className={link}>quote form</QuoteButton> with your vehicle details.
        We&apos;ll get back to you quickly with pricing for ProNano Ceramic, C2 Carbon, or both. Then
        let us know what time works and we&apos;ll match schedules.
      </>
    ),
  },
  {
    q: "What's the legal tint limit in California?",
    a: (
      <>
        Non-reflective tint on the top 4 inches of the windshield, more than 70% light on the front
        side windows, and no specific limit on rear side windows. If the rear window is tinted, dual
        side mirrors are required. Red, amber, and yellow tints aren&apos;t allowed. See the{" "}
        <a href="#law" className={link}>tint law section</a> for details.
      </>
    ),
  },
  {
    q: "What should I expect after my windows are tinted?",
    a: (
      <>
        More privacy, better UV protection, less glare day and night, and a sleeker look.{" "}
        <b>Important:</b> don&apos;t roll down any freshly tinted windows for a few days so the film
        can fully set.
      </>
    ),
  },
  {
    q: "Do you remove old tint?",
    a: "Yes. If your current film is peeling, bubbling, faded, hazy, or discolored, select tint removal on the quote form and tell us which windows need it.",
  },
];

export default function TintLawFaqPage() {
  return (
    <>
      <PageHead eyebrow="California Tint Law" title="Know the limits." />

      {/* scroll-mt clears the fixed header when the FAQ's "#law" link jumps here. */}
      <section id="law" className="scroll-mt-16 pb-[72px]">
        <Container>
          <div className="grid gap-7 md:grid-cols-[1.2fr_1fr] md:items-start lg:grid-cols-[1fr_420px]">
            <div className="reveal divide-y divide-line overflow-hidden rounded-[22px] border border-line bg-page-2">
              {LAWS.map((law) => (
                <div key={law.title} className="flex items-baseline gap-4 px-5 py-[18px]">
                  <div className="w-[84px] shrink-0 text-[24px] font-semibold tracking-[-0.02em] whitespace-nowrap text-brand-hi">
                    {law.mark}
                  </div>
                  <div>
                    <b className="block font-semibold">{law.title}</b>
                    <span className="mt-0.5 block text-[15px] leading-[1.4] text-muted">{law.text}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="reveal mx-auto w-full max-w-[420px] rounded-[22px] border border-line bg-page-2 p-6">
              <svg viewBox="0 0 320 436" width="100%" role="img" aria-label="Diagram of California tint limits by window">
                <rect x="40" y="20" width="240" height="380" rx="70" fill="none" stroke="#a1a1a6" strokeWidth="3" />
                <path d="M70 110 Q160 70 250 110 L240 150 Q160 125 80 150 Z" fill="#3f3f46" />
                {/* The car faces up, so the windshield's top (roof) edge is its back edge. */}
                <path d="M78 142 Q160 117 242 142 L240 150 Q160 125 80 150 Z" className="fill-brand" />
                <rect x="46" y="165" width="22" height="80" rx="6" className="fill-brand" opacity=".35" />
                <rect x="252" y="165" width="22" height="80" rx="6" className="fill-brand" opacity=".35" />
                <rect x="46" y="255" width="22" height="70" rx="6" className="fill-brand" />
                <rect x="252" y="255" width="22" height="70" rx="6" className="fill-brand" />
                <path d="M85 345 Q160 365 235 345 L240 370 Q160 392 80 370 Z" className="fill-brand" />
                <g className="fill-fg" fontSize="12" textAnchor="middle">
                  <text x="160" y="62">Top 4&quot; strip</text>
                  <text x="160" y="210">Front sides</text>
                  <text x="160" y="226" className="fill-muted">70%+ light</text>
                  <text x="160" y="290">Rear sides</text>
                  <text x="160" y="306" className="fill-muted">any shade</text>
                  <text x="160" y="424" className="fill-muted">Rear window · dual mirrors req.</text>
                </g>
              </svg>
            </div>
          </div>
          <p className="reveal mt-[18px] text-center text-[13px] leading-[1.45] text-muted">
            Tint laws change. Check with local law enforcement or the California DMV for the latest
            rules, and look for any county or city ordinances.
          </p>
        </Container>
      </section>

      <section id="faq" className="bg-page-2 py-[72px]">
        <Container>
          <SectionHead eyebrow="FAQ" title="Common questions." />
          {/* Native <details>: opening and closing needs no JavaScript. */}
          <div className="reveal mx-auto max-w-[760px] border-t border-line">
            {FAQS.map((faq, i) => (
              <details key={faq.q} open={i === 0} className="group border-b border-line">
                <summary className="relative cursor-pointer list-none py-5 pr-10 text-[19px] leading-[1.3] font-semibold tracking-[-0.014em] [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  {/* A thin "+" that turns into "×" when open. */}
                  <span aria-hidden className="absolute top-1/2 right-0.5 -mt-[7px] size-3.5 transition-transform duration-250 group-open:rotate-45">
                    <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-muted" />
                    <span className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-muted" />
                  </span>
                </summary>
                <p className="pb-[22px] text-body">{faq.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>
      <RevealOnScroll />
    </>
  );
}
