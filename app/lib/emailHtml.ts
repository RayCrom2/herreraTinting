// The html body of every customer email: the logo on black, the message, red buttons, and a
// row of quick links (payments, email, phone, website). Built from the same blocks as the
// plain-text body, so the two can't say different things.
//
// Email clients ignore <style> sheets and modern CSS, so everything is inline styles on
// tables, the one layout every client (Gmail, Outlook, Apple Mail) renders the same.

// One piece of an email's body. A string is a paragraph; "\n" inside it is a line break, and
// **two asterisks** around words make them stand out (bold red in html, plain in text).
export type EmailBlock =
  | string
  | { button: string; url: string } // a red call-to-action button
  | { code: string };               // a verification code, shown large

export type EmailLinks = {
  logoUrl: string;     // must be an absolute https URL: the image loads from the customer's inbox
  siteUrl: string;
  paymentUrl: string;
  email: string;
  phoneDisplay: string;
  phoneHref: string;   // "tel:…"
  city: string;
};

// The brand colors, from globals.css (--color-page, --color-brand, ...).
const C = {
  page: "#09090b",
  card: "#141417",
  line: "#2a2a30",
  fg: "#f4f4f5",
  body: "#d4d4d8",
  muted: "#a1a1aa",
  brand: "#e3161e",
  brandHi: "#ff4148",
};
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// Every value that goes into the html passes through here first: customer-typed text
// (their name, vehicle) then shows as typed and can't add markup or links of its own.
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// A paragraph's text, escaped, with line breaks kept and bare URLs and the shop's email made
// clickable. Runs on already-escaped text, so a matched URL can't contain a quote or "<".
function paragraphHtml(text: string, email: string): string {
  const linkStyle = `color:${C.brandHi};text-decoration:underline;`;
  return escapeHtml(text)
    // Ends on a non-punctuation character, so a sentence's final "." isn't part of the link.
    .replace(/https?:\/\/[^\s<]*[^\s<.,;:!?)]/g, (url) => `<a href="${url}" style="${linkStyle}">${url}</a>`)
    .replaceAll(escapeHtml(email), (e) => `<a href="mailto:${e}" style="${linkStyle}">${e}</a>`)
    .replace(/\*\*(.+?)\*\*/g, `<strong style="color:${C.brandHi};font-weight:700;">$1</strong>`)
    .replace(/\n/g, "<br>");
}

// The ** markers only mean something in html; plain text and the inbox preview drop them.
function stripEmphasis(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1");
}

// Centered in the card: align="center" for Outlook, margin auto for everything else.
function buttonHtml(label: string, url: string): string {
  return `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:8px auto 24px;">
  <tr><td style="border-radius:10px;background:${C.brand};">
    <a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">${escapeHtml(label)}</a>
  </td></tr>
</table>`;
}

// Email clients strip scripts, so a real "copy" button can't work. Instead the code selects as
// one piece (user-select: all): one tap or double-click selects all six digits, ready to copy.
// letter-spacing only spaces them visually; the copied text has no spaces.
function codeHtml(code: string): string {
  return `<div style="margin:8px 0 6px;padding:16px 0;border:1px solid ${C.line};border-radius:10px;background:${C.page};text-align:center;">
  <span style="font-family:'SFMono-Regular',Consolas,'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:${C.fg};-webkit-user-select:all;user-select:all;">${escapeHtml(code)}</span>
</div>
<p style="margin:0 0 20px;font-family:${FONT};font-size:12px;color:${C.muted};text-align:center;">Press and hold (or double-click) the code to copy it.</p>`;
}

// One outlined pill in the quick-links row. inline-block, so the row wraps on a narrow phone.
function quickLinkHtml(label: string, href: string): string {
  return `<a href="${escapeHtml(href)}" style="display:inline-block;margin:0 4px 8px;padding:9px 16px;border:1px solid ${C.brand};border-radius:999px;font-family:${FONT};font-size:13px;font-weight:600;color:${C.fg};text-decoration:none;">${escapeHtml(label)}</a>`;
}

export function renderEmailHtml({
  subject,
  blocks,
  links,
}: {
  subject: string;
  blocks: EmailBlock[];
  links: EmailLinks;
}): string {
  const body = blocks
    .map((block) => {
      if (typeof block === "string") {
        return `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.body};">${paragraphHtml(block, links.email)}</p>`;
      }
      if ("button" in block) return buttonHtml(block.button, block.url);
      return codeHtml(block.code);
    })
    .join("\n");

  // The hidden preview line inbox lists show next to the subject: the first sentence after "Hi …,".
  const preview = blocks.find((b, i) => i > 0 && typeof b === "string") as string | undefined;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(stripEmphasis(preview ?? ""))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">

      <!-- Logo -->
      <tr><td align="center" style="padding:0 0 24px;">
        <a href="${escapeHtml(links.siteUrl)}"><img src="${escapeHtml(links.logoUrl)}" width="80" height="80" alt="Herrera Tinting" style="display:block;width:80px;height:80px;border:0;border-radius:20px;"></a>
      </td></tr>

      <!-- Message -->
      <tr><td style="background:${C.card};border:1px solid ${C.line};border-top:3px solid ${C.brand};border-radius:14px;padding:32px 28px 16px;">
${body}
      </td></tr>

      <!-- Quick links -->
      <tr><td align="center" style="padding:28px 0 8px;">
        <p style="margin:0 0 12px;font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${C.brandHi};">Need help?</p>
        ${quickLinkHtml("Payment options", links.paymentUrl)}${quickLinkHtml("Email us", `mailto:${links.email}`)}${quickLinkHtml(`Call or text ${links.phoneDisplay}`, links.phoneHref)}${quickLinkHtml("Website", links.siteUrl)}
      </td></tr>

      <!-- Footer -->
      <tr><td align="center" style="padding:12px 0 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${C.muted};">
        Herrera Tinting &middot; ${escapeHtml(links.city)}<br>
        You're getting this because you requested a quote or booked with us.
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

// The same blocks as plain text, for clients that don't show html (and for spam filters,
// which trust emails that carry both). A button becomes its URL on its own line, as before.
export function renderEmailText(blocks: EmailBlock[]): string {
  return blocks
    .map((block) => {
      if (typeof block === "string") return stripEmphasis(block);
      if ("button" in block) return block.url;
      return block.code;
    })
    .join("\n\n");
}
