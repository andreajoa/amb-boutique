import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { convertFromUsd, isMarketCode, markets } from "../../../commerce";
import { getStripe } from "../../../stripe-server";
import { GIFT_CARD_ORDER_TYPE } from "../../../gift-cards/fulfill";
import { GIFT_CARD_MAX_USD, GIFT_CARD_MIN_USD, giftCardsConfigured } from "../../../gift-cards/store";

export const runtime = "nodejs";

type Body = { amountUsd?: unknown; recipientName?: unknown; recipientEmail?: unknown; senderName?: unknown; message?: unknown; sendToMe?: unknown; market?: unknown; visitorId?: unknown };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  if (!stripe || !giftCardsConfigured()) return NextResponse.json({ error: "Gift cards are temporarily unavailable. Please try again shortly." }, { status: 503 });
  const body = await request.json().catch(() => null) as Body | null;
  const amountUsd = Number(body?.amountUsd);
  if (!Number.isInteger(amountUsd) || amountUsd < GIFT_CARD_MIN_USD || amountUsd > GIFT_CARD_MAX_USD) {
    return NextResponse.json({ error: `Choose an amount between $${GIFT_CARD_MIN_USD} and $${GIFT_CARD_MAX_USD}.` }, { status: 400 });
  }
  const sendToMe = body?.sendToMe === true;
  const recipientEmail = sendToMe ? "" : text(body?.recipientEmail, 200).toLowerCase();
  const recipientName = text(body?.recipientName, 80);
  const senderName = text(body?.senderName, 80);
  const message = text(body?.message, 300);
  if (!sendToMe && !EMAIL.test(recipientEmail)) return NextResponse.json({ error: "Enter the recipient's email address." }, { status: 400 });
  if (!sendToMe && !senderName) return NextResponse.json({ error: "Add your name so they know who it's from." }, { status: 400 });

  const market = isMarketCode(body?.market) ? body.market : "US";
  const currency = markets[market].currency.toLowerCase();
  const unitAmount = Math.round(convertFromUsd(amountUsd, market) * 100);
  const origin = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;

  const params: Stripe.Checkout.SessionCreateParams = {
    mode: "payment",
    ui_mode: "embedded_page",
    branding_settings: { display_name: "AMB Boutique" },
    payment_intent_data: {
      description: `AMB Boutique — e-Gift Card $${amountUsd}`,
      statement_descriptor_suffix: "AMB BOUTIQUE",
    },
    line_items: [{
      quantity: 1,
      price_data: {
        currency,
        unit_amount: unitAmount,
        product_data: {
          name: `AMB BOUTIQUE e-Gift Card — $${amountUsd}`,
          description: sendToMe ? "Delivered to your email after payment. Never expires." : `Emailed to ${recipientName || recipientEmail} after payment. Never expires.`,
          metadata: { slug: "amb-e-gift-card", kind: "gift-card", gift_amount_usd: String(amountUsd) },
        },
      },
    }],
    billing_address_collection: "auto",
    customer_creation: "always",
    redirect_on_completion: "always",
    return_url: `${origin}/gift-cards/success?session_id={CHECKOUT_SESSION_ID}`,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
    custom_text: { submit: { message: sendToMe ? "Your gift card code arrives by email right after payment." : `We email the gift card to ${recipientEmail} right after payment, and a copy to you.` } },
    metadata: {
      store: "AMB BOUTIQUE",
      order_type: GIFT_CARD_ORDER_TYPE,
      fulfillment_status: "digital",
      market,
      currency: markets[market].currency,
      gift_amount_usd: String(amountUsd),
      gift_recipient_email: recipientEmail,
      gift_recipient_name: recipientName,
      gift_sender_name: senderName,
      gift_message: message,
      visitor_id: text(body?.visitorId, 100),
    },
  };
  try {
    const session = await stripe.checkout.sessions.create(params);
    if (!session.client_secret) throw new Error("Secure checkout could not be initialized.");
    return NextResponse.json({ clientSecret: session.client_secret, sessionId: session.id });
  } catch (error) {
    console.error("AMB gift card checkout failed", { error: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "Secure checkout could not be started. Please try again." }, { status: 400 });
  }
}
