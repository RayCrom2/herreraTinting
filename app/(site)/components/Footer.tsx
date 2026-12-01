import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { CONTACT, HOURS, NAV_LINKS } from "../site";
import { PrivacyButton, QuoteButton } from "./Sheets";
import { Container } from "./ui";

const item = "block cursor-pointer py-[7px] text-left text-muted hover:text-fg hover:underline";

// Cache Components won't prerender a page that reads the clock directly (new Date()).
// "use cache" lets this one component do it: computed once, kept for a day.
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

// styles.css .fcol: on phones each column is a tap-to-open <details>; from md up they sit
// side by side, always open. Rendering both versions (one hidden per screen size) does that
// with no JavaScript, where the old site used a script to force them open.
function FooterColumn({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <details open={defaultOpen} className="group border-b border-line md:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-semibold text-fg [&::-webkit-details-marker]:hidden">
          {title}
          {/* Chevron: points down closed, up open. */}
          <span aria-hidden className="size-2 -translate-y-0.5 rotate-45 border-r-[1.5px] border-b-[1.5px] border-muted transition-transform group-open:-rotate-[135deg]" />
        </summary>
        <div className="pb-3.5">{children}</div>
      </details>
      <div className="hidden md:block">
        <h4 className="pb-2.5 font-semibold text-fg">{title}</h4>
        {children}
      </div>
    </>
  );
}

export default function Footer() {
  return (
    <footer className="border-t-2 border-brand bg-black pt-10 pb-7 text-[14px] text-muted">
      <Container>
        <div className="border-b border-line pb-6">
          <Link href="/" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.02em] text-fg">
            <Image src="/images/logo.webp" alt="" width={28} height={28} className="size-7 rounded-[7px] object-cover shadow-[0_0_0_1px_var(--color-chrome)]" />
            Herrera Tinting
          </Link>
          <p className="mt-[18px] mb-2 text-[21px] leading-[1.2] font-semibold tracking-[-0.015em] text-fg">
            Precision. Performance. <span className="text-brand-hi">Perfection.</span>
          </p>
          <p className="max-w-[420px]">Automotive window tinting. Driven by service, powered by expertise.</p>
        </div>

        <div className="md:grid md:grid-cols-3 md:gap-10 md:pt-7">
          <FooterColumn title="Explore">
            <ul className="grid gap-0.5">
              {NAV_LINKS.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className={item}>{label}</Link>
                </li>
              ))}
              <li>
                <QuoteButton className={item}>Get a Quote</QuoteButton>
              </li>
            </ul>
          </FooterColumn>

          <FooterColumn title="Contact">
            <ul className="grid gap-0.5">
              <li><a href={CONTACT.phoneHref} className={item}>{CONTACT.phoneDisplay}</a></li>
              <li><a href={`mailto:${CONTACT.email}`} className={`${item} break-all`}>{CONTACT.email}</a></li>
              <li>
                <a href={CONTACT.instagramUrl} target="_blank" rel="noopener" className={item}>
                  Instagram {CONTACT.instagramHandle}
                </a>
              </li>
            </ul>
          </FooterColumn>

          <FooterColumn title="Hours and Location" defaultOpen>
            <table className="mb-1.5 w-full">
              <tbody>
                {HOURS.map(({ days, time }) => (
                  <tr key={days}>
                    <td className="py-1">{days}</td>
                    <td className="py-1 text-right text-fg">{time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="leading-normal">
              <b className="font-semibold text-fg">Appointments only</b>
              <br />
              {CONTACT.city}
            </p>
          </FooterColumn>
        </div>

        <div className="mt-[22px] flex flex-wrap justify-between gap-2.5 text-[12px]">
          <span>
            © <CopyrightYear /> Herrera Tinting. All rights reserved.
          </span>
          <PrivacyButton className="cursor-pointer text-muted underline" />
        </div>
      </Container>
    </footer>
  );
}
