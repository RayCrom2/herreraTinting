import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import BeforeAfter from "./components/BeforeAfter";
import Lightbox from "./components/Lightbox";
import RevealOnScroll from "./components/RevealOnScroll";
import { QuoteButton } from "./components/Sheets";
import {
  buttonClass,
  Container,
  Eyebrow,
  H1,
  H2,
  SectionHead,
  TEXT_LINK,
} from "./components/ui";
import { BEFORE_AFTER } from "./results";
import { CONTACT } from "./site";

// Was index.html.
export const metadata: Metadata = {
  title: "Herrera Tinting | Automotive Window Tint in Rohnert Park, CA",
  description:
    "Ceramic and carbon automotive window tint in Rohnert Park, CA. Appointment-only service, Mon–Sat. Get a free quote from Herrera Tinting.",
};

const PILLS = [
  "UV Protection",
  "Heat Rejection",
  "Glare Reduction",
  "Privacy",
  "No Signal Interference",
];

const FEATURES = [
  "Uncompromising looks",
  "No GPS, satellite radio, or cell phone interference",
  "Color stable, no corrosion or fading",
  "High infrared heat and UV rejection",
  "High optical clarity, low reflectivity, black finish",
  "Factory-backed limited lifetime auto warranty",
];

// `shade` is how dark the swatch is drawn (0 = clear, 1 = black). null = not published.
type Shade = {
  name: string;
  shade: number;
  vlt: string;
  tser: string | null;
  ir: string | null;
  uv: string;
};

const FILMS: {
  name: string;
  tier: string;
  tag: string;
  best: boolean;
  tech: string;
  sheet: string;
  shades: Shade[];
}[] = [
  {
    name: "ProNano Ceramic",
    tier: "Maximum Performance",
    tag: "Highest heat rejection",
    best: true,
    tech: "Nano ceramic technology",
    sheet: "/images/spec-pronano-ceramic.webp",
    shades: [
      {
        name: "PN 70",
        shade: 0.3,
        vlt: "70%",
        tser: "49%",
        ir: "88%",
        uv: "99%",
      },
      {
        name: "PN 50",
        shade: 0.49,
        vlt: "51%",
        tser: null,
        ir: null,
        uv: "99%",
      },
      {
        name: "PN 35",
        shade: 0.65,
        vlt: "35%",
        tser: "58%",
        ir: "76%",
        uv: "99%",
      },
      {
        name: "PN 20",
        shade: 0.82,
        vlt: "18%",
        tser: "62%",
        ir: "76%",
        uv: "99%",
      },
      {
        name: "PN 05",
        shade: 0.96,
        vlt: "4%",
        tser: "66%",
        ir: "76%",
        uv: "99%",
      },
    ],
  },
  {
    name: "C2 Carbon",
    tier: "High Performance",
    tag: "Best value",
    best: false,
    tech: "Nano carbon technology",
    sheet: "/images/spec-c2-carbon.webp",
    shades: [
      {
        name: "C2 50",
        shade: 0.5,
        vlt: "50%",
        tser: "33%",
        ir: "34%",
        uv: "99%",
      },
      {
        name: "C2 35",
        shade: 0.65,
        vlt: "35%",
        tser: "41%",
        ir: "44%",
        uv: "99%",
      },
      {
        name: "C2 20",
        shade: 0.8,
        vlt: "20%",
        tser: "50%",
        ir: "57%",
        uv: "99%",
      },
      {
        name: "C2 05",
        shade: 0.95,
        vlt: "5%",
        tser: "62%",
        ir: "77%",
        uv: "99%",
      },
    ],
  },
];

const POINTS = [
  { title: "Skilled installers", text: "Clean, flawless results" },
  { title: "Premium film", text: "Built for durability" },
  { title: "Home garage", text: "Convenient & personal" },
  { title: "Satisfaction", text: "Guaranteed with \nLifetime Warranty" },
];

const th =
  "border-b border-[#3a3a3c] px-1 pb-2 text-left text-[11px] font-medium tracking-[0.05em] text-[#a1a1a6] uppercase";
const td = "border-b border-[#2c2c2e] px-1 py-[11px]";

export default function HomePage() {
  return (
    <>
      {/* HERO: centred text, then the framed photo, then the benefit pills.
          md and up: text on the left, photo on the right, pills underneath both. */}
      <section className="pt-[52px] pb-4 text-center md:pt-20 md:pb-10">
        <div className="md:mx-auto md:grid md:max-w-[1280px] md:grid-cols-[1fr_1.1fr] md:items-center md:gap-12 md:px-5 lg:gap-16">
          <Container className="md:mx-0 md:max-w-none md:px-0 md:text-left">
            <Eyebrow>Automotive Window Tint</Eyebrow>
            {/* The column is narrower than the page, so the heading scales with it instead. */}
            <h1 className={`${H1} md:text-[clamp(40px,5.4vw,64px)]`}>
              Precision.
              <br />
              Performance.
              <br />
              <span className="text-brand-hi">Perfection.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-[520px] text-[21px] leading-[1.38] md:mx-0 md:text-[19px] lg:text-[21px]">
              Nano ceramic and carbon window film, installed by hand with care.
              Cooler cabin, less glare, more privacy, and a clean black finish.
            </p>
            <div className="mt-[26px] flex flex-wrap items-center justify-center gap-x-7 gap-y-3.5 md:justify-start">
              <QuoteButton className={buttonClass()}>
                Get a Free Quote
              </QuoteButton>
              <a href={CONTACT.phoneHref} className={TEXT_LINK}>
                Call {CONTACT.phoneDisplay}
              </a>
            </div>
            {/* Warranty pill: hugs its text; centred on mobile, left-aligned with the heading on md+. */}
            <div className="mx-auto mt-5 flex w-fit items-center gap-2 rounded-full border border-green-500/40 bg-green-500/10 py-1.5 pr-4 pl-1.5 text-[14px] font-medium text-green-300 md:mx-0">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-green-500 text-black">
                <svg
                  viewBox="0 0 24 24"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M5 12l5 5L20 7" />
                </svg>
              </span>
              Lifetime Warranty Included
            </div>
            <p className="mt-[22px] text-[14px] text-muted">
              <b className="font-semibold text-fg">Mon–Sat</b> · 9am–4pm
              &nbsp;·&nbsp;{" "}
              <b className="font-semibold text-fg">Appointments only</b>
              <br />
              <b className="font-semibold text-fg">
                ProNano Ceramic
              </b> &amp; <b className="font-semibold text-fg">C2 Carbon</b>{" "}
              films
            </p>
          </Container>

          <div className="relative mx-2.5 mt-10 aspect-[4/3] overflow-hidden rounded-[28px] bg-page-2 shadow-frame sm:mx-auto sm:mt-12 sm:max-w-[940px] md:mx-0 md:mt-0 md:max-w-none">
            <Image
              src="/images/herrera-tinting-hero.jpg"
              alt="A freshly tinted silver Mercedes-AMG C63 in the Herrera Tinting garage"
              fill
              preload
              sizes="(min-width: 1280px) 616px, (min-width: 768px) 52vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>

        {/* Phones: one row you can swipe sideways. sm and up: centred and wrapping. */}
        <div
          aria-label="Benefits"
          className="flex gap-2 overflow-x-auto px-5 pt-[22px] [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:overflow-visible md:pt-12 [&::-webkit-scrollbar]:hidden"
        >
          {PILLS.map((pill) => (
            <span
              key={pill}
              className="flex-none rounded-full border border-line bg-page-2 px-4 py-2 text-[14px] font-medium"
            >
              {pill}
            </span>
          ))}
        </div>
      </section>

      {/* BEFORE & AFTER teaser: the first three pairs. */}
      <section id="results" className="bg-page-2 py-[72px]">
        <Container>
          <SectionHead eyebrow="Before & After" title="See the difference." />
          <div className="grid gap-7 lg:grid-cols-3 lg:gap-5">
            {BEFORE_AFTER.slice(0, 3).map((pair) => (
              <BeforeAfter key={pair.vehicle} pair={pair} />
            ))}
          </div>
          <div className="reveal mt-8 text-center">
            <Link href="/our-work" className={TEXT_LINK}>
              See all our work
            </Link>
          </div>
        </Container>
      </section>

      {/* FILMS: the black tile with a faint red glow at the top. scroll-mt clears the
          fixed header when the quote form's "Compare films" link jumps here. */}
      <section
        id="films"
        className="scroll-mt-16 border-y border-line bg-black bg-[radial-gradient(120%_60%_at_50%_0,rgb(227_22_30/0.14),transparent_70%)] py-[72px] text-[#f5f5f7]"
      >
        <Container>
          <SectionHead
            eyebrow="Our Films"
            title="Two films. One standard of install."
          >
            Both films share the same clean black look and won&apos;t interfere
            with your GPS, satellite radio, or phone. Ceramic is for maximum
            heat rejection. Carbon is the best value.
          </SectionHead>

          <div className="grid gap-3.5 md:grid-cols-2">
            {FILMS.map((film) => (
              <article
                key={film.name}
                className="reveal relative rounded-[28px] border border-line bg-card px-[22px] pt-[30px] pb-[26px] md:px-[30px] md:pt-9 md:pb-[30px]"
              >
                <span
                  className={`mb-4 inline-block rounded-full px-3 py-[5px] text-[12px] font-semibold ${film.best ? "bg-brand text-white" : "bg-[#3a3a3c] text-[#f5f5f7]"}`}
                >
                  {film.tag}
                </span>
                <h3 className="text-[32px] leading-[1.1] font-semibold tracking-[-0.012em]">
                  {film.name}
                </h3>
                <div className="mt-1 mb-[22px] text-[#a1a1a6]">{film.tier}</div>

                <ul>
                  {[film.tech, ...FEATURES].map((f) => (
                    <li
                      key={f}
                      className="flex gap-3 border-t border-[#2c2c2e] py-[9px] text-[15px] leading-[1.4] text-[#e8e8ed]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="mt-[3px] size-4 shrink-0 text-brand-hi"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M5 12l5 5L20 7" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>

                <table className="mt-[22px] w-full border-collapse text-[13px] min-[381px]:text-[14px]">
                  <thead>
                    <tr>
                      <th className={th}>Shade</th>
                      <th className={th}>VLT</th>
                      <th className={th}>TSER</th>
                      <th className={th}>IR</th>
                      <th className={th}>UV</th>
                    </tr>
                  </thead>
                  <tbody>
                    {film.shades.map((s) => (
                      <tr key={s.name}>
                        <td
                          className={`${td} flex items-center gap-1.5 font-semibold whitespace-nowrap min-[381px]:gap-[9px]`}
                        >
                          {/* A glass-blue swatch darkened by `shade`. */}
                          <span
                            className="h-[15px] w-[18px] flex-none rounded border border-white/25 min-[381px]:w-6"
                            style={{
                              background: `linear-gradient(rgba(0,0,0,${s.shade}),rgba(0,0,0,${s.shade})),linear-gradient(135deg,#9fb4c9,#e3ecf3)`,
                            }}
                          />
                          {s.name}
                        </td>
                        <td className={td}>{s.vlt}</td>
                        <td className={`${td} font-semibold text-brand-hi`}>
                          {s.tser ?? "—"}
                        </td>
                        <td className={td}>{s.ir ?? "—"}</td>
                        <td className={td}>{s.uv}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="pb-3">
                  <Lightbox
                    src={film.sheet}
                    alt={`${film.name} manufacturer spec sheet`}
                    className={`${TEXT_LINK} absolute bottom-2 right-5 text-[15px]!`}
                  >
                    View manufacturer spec sheet
                  </Lightbox>
                </div>
              </article>
            ))}
          </div>

          <p className="reveal mt-[22px] text-center text-[13px] leading-[1.45] text-[#a1a1a6]">
            Both films are made by Geoshield.{" "}
            <b className="font-semibold text-[#e8e8ed]">VLT</b> = visible light
            let through (lower is darker).{" "}
            <b className="font-semibold text-[#e8e8ed]">TSER</b> = total solar
            energy rejected. <b className="font-semibold text-[#e8e8ed]">IR</b>{" "}
            = infrared heat rejected. Figures from the manufacturer spec sheets.
          </p>

          <div className="reveal mt-6 rounded-[22px] border border-line bg-card px-[22px] py-6">
            <h4 className="mb-2 text-[19px] font-semibold text-[#f5f5f7]">
              Carbon vs. Ceramic: what&apos;s the difference?
            </h4>
            <p className="text-[15px] leading-normal text-[#a1a1a6]">
              Carbon film uses carbon particles to block heat and UV. It&apos;s
              affordable, keeps the cabin cooler, and doesn&apos;t affect
              signals. Ceramic film uses non-metallic, non-conductive ceramic
              particles and gives the strongest heat rejection and UV protection
              we offer. Pick ceramic for peak performance and carbon for the
              best balance of performance and price. Not sure? Ask for a quote
              on both.
            </p>
          </div>
        </Container>
      </section>

      {/* ABOUT: photo with a badge, then the story. Side by side from md. */}
      <section id="about" className="py-[72px]">
        <Container className="grid items-center gap-9 md:grid-cols-2 md:gap-14">
          <div className="reveal relative aspect-[4/5] overflow-hidden rounded-[28px] bg-page-2 shadow-frame">
            <Image
              src="/images/about.webp"
              alt="Freshly tinted vehicle at Herrera Tinting"
              fill
              sizes="(min-width: 1280px) 592px, (min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
            <div className="absolute bottom-3.5 left-3.5 rounded-2xl border border-l-[3px] border-chrome border-l-brand bg-[rgb(9_9_11/0.7)] px-4 py-3 text-[15px] leading-[1.3] font-semibold backdrop-blur-[20px] backdrop-saturate-[1.8]">
              Driven by service
              <small className="block text-[13px] font-normal text-muted">
                Powered by expertise
              </small>
            </div>
          </div>

          <div className="reveal">
            <Eyebrow>About Us</Eyebrow>
            <h2 className={`${H2} mb-[18px]`}>
              Your trusted window tinting experts.
            </h2>
            <p className="mb-3.5 text-body">
              Herrera Tinting is a local shop focused on one thing: top-quality
              automotive window tint. Every install is done with precision using
              premium film, so it looks right and lasts.
            </p>
            <p className="mb-3.5 text-body">
              We work out of our home garage in Rohnert Park. That keeps the
              experience convenient and personal, with no compromise on quality.
              Your satisfaction is the goal on every car.
            </p>
            <div className="mt-6 mb-7 grid grid-cols-2 gap-2.5">
              {POINTS.map((p) => (
                <div
                  key={p.title}
                  className="rounded-[18px] border border-line bg-page-2 p-4"
                >
                  <b className="block text-[15px] font-semibold">{p.title}</b>
                  <span className="mt-0.5 block text-[13px] leading-[1.35] text-muted whitespace-pre-line">
                    {p.text}
                  </span>
                </div>
              ))}
            </div>
            <QuoteButton className={`md:w-full ${buttonClass()}`}>
              Work with us
            </QuoteButton>
          </div>
        </Container>
      </section>
      <RevealOnScroll />
    </>
  );
}
