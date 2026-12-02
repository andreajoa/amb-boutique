import "server-only";
import { ambResendFromEmail } from "../email/resend-config";
import { deliverAmbEmail } from "../email/transport";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://ambboutique.online").replace(/\/$/, "");
const SUPPORT = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "info@ambboutique.online";

const esc = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
const usd = (value: number) => `$${value.toFixed(value % 1 ? 2 : 0)}`;

function cardHtml(opts: { heading: string; intro: string; code: string; amountUsd: number; fromName?: string | null; message?: string | null }) {
  const note = opts.message?.trim()
    ? `<tr><td style="padding:0 40px 28px"><p style="margin:0;padding:18px 20px;border-left:2px solid #c9a35d;background:#faf6ef;font:italic 17px/1.5 Georgia,serif;color:#15130f">“${esc(opts.message.trim())}”${opts.fromName ? `<br><span style="font:13px/1.6 Arial,sans-serif;font-style:normal;color:#6a645c">— ${esc(opts.fromName)}</span>` : ""}</p></td></tr>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f3efe8;padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff">
<tr><td style="padding:34px 40px 10px;text-align:center;font:600 26px/1 Georgia,serif;letter-spacing:.17em;color:#15130f">AMB<br><span style="font:8px/2.4 Arial,sans-serif;letter-spacing:.55em">BOUTIQUE</span></td></tr>
<tr><td style="padding:18px 40px 8px;text-align:center"><p style="margin:0 0 10px;font:500 11px/1 Arial,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#821a2a">E-gift card</p><h1 style="margin:0;font:400 34px/1.1 Georgia,serif;color:#15130f">${esc(opts.heading)}</h1><p style="margin:14px 0 0;font:15px/1.6 Arial,sans-serif;color:#6a645c">${esc(opts.intro)}</p></td></tr>
<tr><td style="padding:26px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0c1d17;border-radius:10px"><tr><td style="padding:30px 28px;text-align:center;color:#f7f0e2">
<p style="margin:0;font:600 18px/1 Georgia,serif;letter-spacing:.17em">AMB BOUTIQUE</p>
<p style="margin:18px 0 6px;font:400 48px/1 Georgia,serif;color:#f6dfae">${usd(opts.amountUsd)}</p>
<p style="margin:0 0 18px;font:11px/1 Arial,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#c9c0ad">Gift card code</p>
<p style="margin:0;display:inline-block;padding:12px 18px;border:1px solid #e4c98f;font:600 20px/1 'Courier New',monospace;letter-spacing:.12em;color:#ffffff">${esc(opts.code)}</p>
</td></tr></table></td></tr>
${note}
<tr><td style="padding:0 40px 30px;text-align:center"><a href="${SITE}/holiday" style="display:inline-block;background:#15130f;color:#ffffff;text-decoration:none;padding:16px 30px;font:500 12px/1 Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase">Start shopping</a></td></tr>
<tr><td style="padding:0 40px 34px;font:13px/1.7 Arial,sans-serif;color:#6a645c">
<b style="color:#15130f">How to use it:</b> add pieces to your bag, enter the code in the <i>Gift card</i> field and continue to checkout. Any remaining balance stays on the card for your next order. Check your balance anytime at <a href="${SITE}/gift-cards#balance" style="color:#821a2a">${SITE.replace(/^https?:\/\//, "")}/gift-cards</a>.<br><br>
The card never expires, has no fees, works on any piece in US, Canadian, UK, Australian and New Zealand orders, and can be combined with our offers. It cannot be exchanged for cash except where required by law. Keep this code private: anyone with it can spend the balance. Questions? <a href="mailto:${SUPPORT}" style="color:#821a2a">${SUPPORT}</a></td></tr>
</table></body></html>`;
}

function cardText(opts: { heading: string; intro: string; code: string; amountUsd: number; message?: string | null; fromName?: string | null }) {
  return [opts.heading, "", opts.intro, "", `Amount: ${usd(opts.amountUsd)}`, `Gift card code: ${opts.code}`, opts.message ? `\n“${opts.message}”${opts.fromName ? ` — ${opts.fromName}` : ""}` : "", "", `Shop: ${SITE}/holiday`, `Check your balance: ${SITE}/gift-cards#balance`, "", "Enter the code in the Gift card field of your bag before checkout. The card never expires and has no fees.", `Questions? ${SUPPORT}`].join("\n");
}

export async function sendGiftCardEmails(input: {
  code: string;
  amountUsd: number;
  purchaserEmail?: string | null;
  purchaserName?: string | null;
  recipientEmail?: string | null;
  recipientName?: string | null;
  message?: string | null;
}) {
  const from = ambResendFromEmail();
  const sent: string[] = [];
  const fromName = input.purchaserName?.trim() || null;
  const recipient = input.recipientEmail?.trim().toLowerCase() || "";
  const purchaser = input.purchaserEmail?.trim().toLowerCase() || "";

  if (recipient && recipient !== purchaser) {
    const opts = {
      heading: `${input.recipientName?.trim() ? `${input.recipientName.trim()}, you` : "You"}'ve received a gift`,
      intro: `${fromName || "Someone special"} sent you an AMB BOUTIQUE e-gift card.`,
      code: input.code, amountUsd: input.amountUsd, fromName, message: input.message,
    };
    await deliverAmbEmail({ from, to: [recipient], replyTo: SUPPORT, subject: `${fromName || "Someone"} sent you an AMB BOUTIQUE gift card`, html: cardHtml(opts), text: cardText(opts), tags: [{ name: "type", value: "gift_card" }] }, { followUp: false });
    sent.push("recipient");
  }
  if (purchaser) {
    const toSomeoneElse = Boolean(recipient && recipient !== purchaser);
    const opts = {
      heading: toSomeoneElse ? "Your gift is on its way" : "Your AMB gift card",
      intro: toSomeoneElse
        ? `We emailed the gift card to ${input.recipientName?.trim() || recipient} at ${recipient}. Here is a copy of the code for your records.`
        : "Thank you for your order. Here is your gift card, ready to give or to use.",
      code: input.code, amountUsd: input.amountUsd, fromName: toSomeoneElse ? fromName : null, message: input.message,
    };
    await deliverAmbEmail({ from, to: [purchaser], replyTo: SUPPORT, subject: toSomeoneElse ? "Your AMB BOUTIQUE gift card was sent" : "Your AMB BOUTIQUE gift card", html: cardHtml(opts), text: cardText(opts), tags: [{ name: "type", value: "gift_card_receipt" }] }, { followUp: false });
    sent.push("purchaser");
  }
  return sent;
}
