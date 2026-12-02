import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "../../../stripe-server";
import { abandonCheckout, completeJourney, failJourney } from "../../../email/commerce-lifecycle";
import { storeManagerSyncToken } from "../../../store-manager-auth";
import { fulfillGiftCardSession, isGiftCardSession, sessionIsPaid } from "../../../gift-cards/fulfill";
import { captureGiftCardHold, extendGiftCardHold, releaseGiftCardHold } from "../../../gift-cards/store";

// Gift card usado como pagamento: a reserva feita no checkout vira gasto quando o pedido é pago
// e volta ao saldo quando o checkout expira ou o pagamento assíncrono falha.
async function settleGiftCard(session: Stripe.Checkout.Session, outcome: "capture" | "release") {
  const holdId = session.metadata?.gift_card_hold;
  if (!holdId) return;
  try {
    if (outcome === "capture") await captureGiftCardHold(holdId);
    else await releaseGiftCardHold(holdId);
  } catch (error) {
    console.error("AMB gift card settlement failed", { sessionId: session.id, outcome, error: error instanceof Error ? error.message : "unknown" });
    throw error;
  }
  if (outcome === "release") {
    const coupon = session.discounts?.[0]?.coupon;
    const couponId = typeof coupon === "string" ? coupon : coupon?.id;
    if (couponId) await getStripe()?.coupons.del(couponId).catch(() => undefined);
  }
}

export const runtime = "nodejs";

// The Stripe account is shared by several projects (Trilha Aprova, FollowMe, FlowNexa, Atenza…) and every endpoint
// receives every checkout event. Only sessions created by this store's checkout (metadata.store) are AMB orders;
// anything else must be ignored, or other projects' buyers get AMB order e-mails and land in the AMB contact list.
const AMB_STORE_TAG = "AMB BOUTIQUE";
function isAmbSession(session: { metadata?: Record<string, string> | null } | null | undefined) {
  return session?.metadata?.store === AMB_STORE_TAG;
}

async function forwardForFulfillment(session: Stripe.Checkout.Session, eventType: string) {
  const destination =
    process.env.ORDER_FULFILLMENT_WEBHOOK_URL?.trim() ||
    "https://aliexpress-store-manager-six.vercel.app/api/stores/amb-boutique-store/amb/orders/webhook";
  const secret =
    storeManagerSyncToken() ||
    process.env.ORDER_FULFILLMENT_WEBHOOK_SECRET?.trim();

  if (!secret) {
    throw new Error("Store Manager fulfillment authentication is not configured.");
  }

  const response = await fetch(destination, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": session.id,
      Authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify({
      eventType,
      sessionId: session.id,
      paymentIntentId:
        typeof session.payment_intent === "string" ? session.payment_intent : null,
      amountTotal: session.amount_total,
      currency: session.currency,
    }),
    cache: "no-store",
  });

  const detail = await response.text().catch(() => "");
  if (!response.ok) {
    throw new Error(
      `Fulfillment destination returned ${response.status}${detail ? `: ${detail.slice(0, 500)}` : ""}.`,
    );
  }
  return {
    ok: true,
    status: response.status,
    detail: detail.slice(0, 500),
  };
}

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!stripe || !webhookSecret || !signature) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  try {
    const event = stripe.webhooks.constructEvent(await request.text(), signature, webhookSecret);
    if (event.type.startsWith("checkout.session.") && !isAmbSession(event.data.object as Stripe.Checkout.Session)) {
      return NextResponse.json({ received: true, ignored: "other_store" });
    }
    // Compra de e-gift card: produto digital. Emite o código e envia por e-mail; nada vai para o fornecedor.
    if (event.type.startsWith("checkout.session.") && isGiftCardSession(event.data.object as Stripe.Checkout.Session)) {
      const session = event.data.object as Stripe.Checkout.Session;
      if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") && sessionIsPaid(session)) {
        const issued = await fulfillGiftCardSession(session);
        return NextResponse.json({ received: true, giftCard: issued ? { created: issued.created, last4: issued.last4 } : null });
      }
      return NextResponse.json({ received: true, giftCard: null });
    }
    let fulfillmentResult: Record<string, unknown> | null = null;
    if (event.type === "checkout.session.completed" && !sessionIsPaid(event.data.object) && event.data.object.metadata?.gift_card_hold) {
      await extendGiftCardHold(event.data.object.metadata.gift_card_hold);
    }
    if (event.type === "checkout.session.completed" && sessionIsPaid(event.data.object)) {
      await settleGiftCard(event.data.object, "capture");
      await completeJourney(event.data.object);
      fulfillmentResult = await forwardForFulfillment(event.data.object, event.type).catch((error) => {
        const message = error instanceof Error ? error.message : "unknown";
        console.error("AMB fulfillment forward failed", {
          sessionId: event.data.object.id,
          error: message,
        });
        return { ok: false, error: message };
      });
    }
    if (event.type === "checkout.session.async_payment_succeeded") {
      await settleGiftCard(event.data.object, "capture");
      await completeJourney(event.data.object);
      fulfillmentResult = await forwardForFulfillment(event.data.object, event.type).catch((error) => {
        const message = error instanceof Error ? error.message : "unknown";
        console.error("AMB fulfillment forward failed", {
          sessionId: event.data.object.id,
          error: message,
        });
        return { ok: false, error: message };
      });
    }
    if (event.type === "checkout.session.async_payment_failed") {
      console.warn("AMB asynchronous payment failed", { sessionId: event.data.object.id });
      await settleGiftCard(event.data.object, "release");
      await failJourney(event.data.object);
    }
    if (event.type === "checkout.session.expired") {
      await settleGiftCard(event.data.object, "release");
      await abandonCheckout(event.data.object);
    }
    return NextResponse.json({ received: true, fulfillment: fulfillmentResult });
  } catch (error) {
    console.error("AMB Stripe webhook failed", {
      error: error instanceof Error ? error.message : "Invalid webhook.",
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid webhook." }, { status: 400 });
  }
}
