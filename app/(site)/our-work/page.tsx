import type { Metadata } from "next";
import Image from "next/image";
import BeforeAfter from "../components/BeforeAfter";
import Lightbox from "../components/Lightbox";
import PhotoRail from "../components/PhotoRail";
import RevealOnScroll from "../components/RevealOnScroll";
import { Container, FRAME_GLOW, PageHead, SectionHead, TEXT_LINK } from "../components/ui";
import { BEFORE_AFTER } from "../results";
import { CONTACT } from "../site";

// Was our-work.html.
export const metadata: Metadata = {
  title: "Our Work | Herrera Tinting",
  description: "Before and after photos of window tint installs at Herrera Tinting in Rohnert Park, CA.",
};

const GALLERY = [
  { src: "/images/hero.webp", alt: "Dodge Charger in the Herrera Tinting garage" },
  { src: "/images/about.webp", alt: "BMW 3 Series after tint" },
  { src: "/images/gallery-ford-mustang.webp", alt: "Ford Mustang in the shop" },
  { src: "/images/gallery-range-rover-velar.webp", alt: "Range Rover Velar after tint" },
  { src: "/images/IMG_4564.jpg", alt: "Tinting the windows of a red Corvette Z06" },
  { src: "/images/IMG_4619.jpg", alt: "Red Corvette Z06 in the shop" },
  { src: "/images/IMG_3379.jpg", alt: "Red BMW M3 after tint" },
  { src: "/images/IMG_1088.jpg", alt: "Blue Chevrolet Camaro SS after tint" },
  { src: "/images/IMG_3214.jpg", alt: "White Cadillac CTS-V coupe after tint" },
  { src: "/images/IMG_1452.jpg", alt: "Black Cadillac CT5 after tint" },
  { src: "/images/IMG_3935.jpg", alt: "Black Porsche Cayenne after tint" },
  { src: "/images/IMG_1497.jpg", alt: "White BMW XM after tint" },
  { src: "/images/IMG_1024.jpg", alt: "Red Lexus RX after tint" },
  { src: "/images/IMG_1638.jpg", alt: "Gray Kia Sorento after tint" },
  { src: "/images/IMG_5644.jpg", alt: "Orange Volkswagen Jetta after tint" },
];

// Icon shapes for the info list (24×24, stroked).
const INFO: { icon: React.ReactNode; strong: string; rest: string }[] = [
  { icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />, strong: "DM year, make, model", rest: " for quotes" },
  { icon: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>, strong: "Appointments only", rest: ", Mon–Sat" },
  { icon: <><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>, strong: CONTACT.city, rest: "" },
];

export default function OurWorkPage() {
  return (
    <>
      <PageHead eyebrow="Our Work" title="See the difference.">
        Drag the slider on any photo to compare the factory glass with the finished tint.
      </PageHead>

      {/* All six pairs: one column on phones, two from lg. */}
      <section id="all-work" className="pb-[72px]">
        <Container className="grid gap-7 lg:grid-cols-2 lg:gap-5">
          {/* The first row (one pair on phones, two from lg) is on screen when the page opens. */}
          {BEFORE_AFTER.map((pair, i) => (
            <BeforeAfter key={pair.vehicle} pair={pair} sizes="(min-width: 1280px) 610px, (min-width: 1024px) 50vw, 100vw" eager={i < 2} />
          ))}
        </Container>
      </section>

      <section id="gallery" className="bg-page-2 py-[72px]">
        <Container>
          <SectionHead eyebrow="In The Shop" title="Fresh off the bay.">
            See more work and daily updates on Instagram{" "}
            <a href={CONTACT.instagramUrl} target="_blank" rel="noopener" className="text-brand-hi">
              {CONTACT.instagramHandle}
            </a>
            .
          </SectionHead>
        </Container>

        {/* The rail: a sideways-scrolling row that snaps photo by photo. Tap one to enlarge. */}
        <PhotoRail>
          {GALLERY.map((photo) => (
            <Lightbox
              key={photo.src}
              src={photo.src}
              alt={photo.alt}
              // No overflow-hidden here (it would clip FRAME_GLOW's shadow): the photo
              // rounds its own corners instead.
              className={`relative aspect-[4/5] max-w-[360px] flex-[0_0_78%] cursor-zoom-in snap-start rounded-[28px] bg-card ${FRAME_GLOW} focus-visible:after:opacity-100`}
            >
              {/* sizes is the photo's drawn width, not the card's: to fill the 4:5 card, a 4:3
                  landscape photo is drawn 5/3 as wide as the card (360px -> 600px, 78vw -> 130vw)
                  and cropped. The card's own width here would load a file too small and look blurry. */}
              <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 462px) 600px, 130vw" className="rounded-[28px] object-cover" />
            </Lightbox>
          ))}
        </PhotoRail>

        <Container>
          <ul className="reveal mt-7 divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-card">
            {INFO.map((row) => (
              <li key={row.strong} className="flex items-center gap-3.5 px-5 py-4 text-[15px] text-muted">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-[22px] shrink-0 text-brand-hi" aria-hidden>
                  {row.icon}
                </svg>
                <span>
                  <b className="font-semibold text-fg">{row.strong}</b>
                  {row.rest}
                </span>
              </li>
            ))}
          </ul>
          <div className="reveal mt-8 text-center">
            <a href={CONTACT.instagramUrl} target="_blank" rel="noopener" className={TEXT_LINK}>
              View more on Instagram
            </a>
          </div>
        </Container>
      </section>
      <RevealOnScroll />
    </>
  );
}
