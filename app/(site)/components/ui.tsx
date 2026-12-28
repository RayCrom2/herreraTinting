// Small shared pieces of the new site design (styles.css). Server components.
// "reveal" in a className = fades up on scroll (see RevealOnScroll.tsx); the headings
// below include it, like the original HTML.

// .wrap: centred, 1280px max, 20px side padding.
export function Container({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1280px] px-5 ${className}`}>
      {children}
    </div>
  );
}

// Brighter photo frame on hover (styles.css :hover{box-shadow:var(--frame-hi)}), done cheaply.
// Animating box-shadow itself repaints the big blurred shadow every frame, and with a mouse
// the hover flips on and off as photos scroll under the cursor, so desktop scrolling
// repainted constantly. Instead the bright shadow sits on an ::after layer that's painted
// once and only fades its opacity, which the GPU does without repainting.
// Needs: the element is `relative`, has its rounded-* set, and is NOT overflow-hidden (that
// would clip the shadow); put any clipping on an inner element instead.
export const FRAME_GLOW =
  "shadow-frame after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-frame-hi after:transition-opacity after:duration-300 hover:after:opacity-100";

// Heading sizes (styles.css h1 / h2).
export const H1 =
  "text-[clamp(40px,11vw,64px)] leading-[1.07] font-semibold tracking-[-0.018em]";
export const H2 =
  "text-[clamp(32px,8.6vw,48px)] leading-[1.1] font-semibold tracking-[-0.014em]";

// .btn: the red pill. `small` is .btn.sm (the header's quote button).
// Full width on phones; from md it sizes to its text instead of spanning the column.
export function buttonClass(small = false) {
  return `inline-flex cursor-pointer w-full md:w-auto items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-dk ${
    small ? "min-h-[30px] px-3.5 text-[14px]" : "min-h-11 px-6 text-[17px]"
  }`;
}

// .link: red text with a "›" that nudges right on hover.
export const TEXT_LINK =
  "inline-flex cursor-pointer items-center text-[17px] text-brand-hi hover:underline after:ml-[0.35em] after:text-[1.25em] after:leading-none after:transition-transform after:content-['›'] hover:after:translate-x-[3px]";

// .eyebrow: the small red line above a heading.
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 block text-[17px] font-semibold text-brand-hi">
      {children}
    </span>
  );
}

// .head: centred eyebrow + h2 + optional .sub line, above a section's content.
export function SectionHead({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode; // the .sub line, if any
}) {
  return (
    <div className="reveal mb-9 text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className={H2}>{title}</h2>
      {children && <Sub>{children}</Sub>}
    </div>
  );
}

// .sub: the grey intro line under a heading.
export function Sub({ children }: { children: React.ReactNode }) {
  return (
    <p className="mx-auto mt-3 max-w-[620px] text-[19px] leading-[1.42] text-muted">
      {children}
    </p>
  );
}

// .page-head: the centred title block at the top of an inner page.
export function PageHead({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <Container className="reveal pt-[60px] pb-11 text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className={`${H1} mt-0.5`}>{title}</h1>
      {children && <Sub>{children}</Sub>}
    </Container>
  );
}
