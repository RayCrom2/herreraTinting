import "server-only";
import { Resend } from "resend";
import { CONTACT } from "@/app/(site)/site";

type EmailContent = { subject: string; paragraphs: string[] };

// The words of each email, by keyType. Sent as plain text, so customer-typed values
// (their name) show exactly as typed and can't inject markup. Escape them first if
// this ever moves to an html body.
function buildEmail(
  keyType: string,
  { recipientName, code, link }: { recipientName: string; code?: string; link?: string },
): EmailContent {
  switch (keyType) {
    case "verify": {
      if (!code) throw new Error("The verify email needs a code");
      const paragraphs = [
        `Hi ${recipientName},`,
        `Thanks for requesting a quote from Herrera Tinting. To confirm this is your email address, enter this code on the quote form:`,
        code,
        `The code expires in 10 minutes. If it runs out, you can request a new one from the form.`,
      ];
      // The /verify/[token] link, for when they've closed the form. Optional until that route exists.
      if (link) {
        paragraphs.push(`Closed the page already? Confirm here instead: ${link}`);
      }
      paragraphs.push(
        `Didn't request a quote? You can ignore this email; nothing happens unless the code is entered. If you keep getting these, let us know at ${CONTACT.email}.`,
        `Herrera Tinting`,
      );
      return {
        // Code in the subject so it shows in the phone's notification without opening the email.
        subject: `${recipientName}, your Herrera Tinting code is ${code}`,
        paragraphs,
      };
    }
    case "verified": {
      return {
        subject: `${recipientName}, we've received your Herrera Tinting quote request`,
        paragraphs: [
          `Hi ${recipientName},`,
          `Thanks for confirming your email. Your quote request is in, and you can expect your quote from us within 24 hours.`,
          `Questions in the meantime? Reply to this email or reach us at ${CONTACT.email}.`,
          `Herrera Tinting`,
        ],
      };
    }
    case "send_quote_link": {
      if (!link) throw new Error("The send_quote_link email needs a link");
      return {
        subject: `${recipientName}, your Herrera Tinting quote is ready`,
        paragraphs: [
          `Hi ${recipientName},`,
          `Your quote from Herrera Tinting is ready. Open the link below to see your options and pricing, and pick the one you'd like:`,
          link,
          `The link works for 14 days. Once you accept, you'll be able to book your appointment.`,
          `Questions about your quote? Reply to this email or reach us at ${CONTACT.email}.`,
          `Herrera Tinting`,
        ],
      };
    }
    case "send_booking_link": {
      if (!link) throw new Error("The send_booking_link email needs a link");
      return {
        subject: `${recipientName}, book your Herrera Tinting appointment`,
        paragraphs: [
          `Hi ${recipientName},`,
          `Thanks for accepting your quote. If you didn't finish booking, you can pick your appointment time here:`,
          link,
          `The link works for 14 days and can be used once.`,
          `Questions? Reply to this email or reach us at ${CONTACT.email}.`,
          `Herrera Tinting`,
        ],
      };
    }
    default:
      throw new Error(`No email content for keyType "${keyType}"`);
  }
}

interface resendKeysProps {
    key: string | undefined;
    message: string;
}

const resendKeys: Record<string, resendKeysProps> = {
    verify: {key: process.env.RESEND_API_KEY_VERIFY_EMAIL, message: "This is what you would see after submitting a quote, but still needing to verify email"},
    verified: {key: process.env.RESEND_API_KEY_QUOTE_RECEIVED, message: "Sent once the code is confirmed: the request is in, quote within 24 hours"},
    send_quote_link: {key: process.env.RESEND_API_KEY_QUOTE_RECEIVED, message: "Sent once the quote has been locked and sent to the customer's email"},
    send_booking_link: {key: process.env.RESEND_API_KEY_QUOTE_RECEIVED, message: "Sent once the customer accepts a quote: the link to book their appointment"},
}


export async function sendEmail({
recipient,
recipientName,
keyType,
link,
code,
}:
{   
recipient: string;
recipientName: string;
keyType: keyof typeof resendKeys;
link?: string;
code?: string;
}): Promise<boolean> { // true only when Resend accepted the email; every failure is logged here

    const key = resendKeys[keyType].key;
    const from = process.env.EMAIL_AUTO_REPLY;

    if (!key || !from) {
        console.error(`[confirmation] Missing resendKeys[${keyType}]`);
        return false;
    }
    // No address, nothing sent: report it as not sent so the caller doesn't think it went out.
    if (!recipient) return false;

  try {
    // Inside the try so a buildEmail mistake (e.g. no code) returns false instead of crashing the caller.
    const { subject, paragraphs } = buildEmail(keyType, { recipientName, code, link });
    const resend = new Resend(key);
    const { error } = await resend.emails.send({
      from,
      to: recipient,
      // Replies reach the team's inbox rather than the auto-reply address.
      replyTo: from,
      subject,
      text: paragraphs.join("\n\n"), // blank line between paragraphs
    });
    if (error) {
      console.error("[confirmation] Resend returned an error:", error);
      return false;
    }
    return true;
  } catch (cause) {
    console.error("[confirmation] Send threw:", cause);
    return false;
  }
}