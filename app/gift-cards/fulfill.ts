import "server-only";
import type Stripe from "stripe";
import { sendGiftCardEmails } from "./email";
import { issueGiftCard, markGiftCardDelivered } from "./store";

export const GIFT_CARD_ORDER_TYPE = "gift-card";

export function isGiftCardSession(session: Pick<Stripe.Checkout.Session, "metadata">) {
  return session.metadata?.store === "AMB BOUTIQUE" && session.metadata?.order_type === GIFT_CARD_ORDER_TYPE;
}

export function sessionIsPaid(session: Pick<Stripe.Checkout.Session, "payment_status">) {
  return session.payment_status === "paid" || session.payment_status === "no_payment_required";
}

/**
 * Emite o cartão de uma compra paga e envia os e-mails uma única vez (idempotente por sessão).
 * Chamado pelo webhook e pela página de confirmação; quem chegar primeiro cria e envia.
 * Devolve o código só para quem o criou — a página mostra o código quando foi ela que emitiu.
 */
export async function fulfillGiftCardSession(session: Stripe.Checkout.Session) {
  if (!isGiftCardSession(session) || !sessionIsPaid(session)) return null;
  const meta = session.metadata || {};
  const amountUsd = Number(meta.gift_amount_usd);
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) throw new Error(`Gift card session ${session.id} has no amount.`);
  const purchaserEmail = session.customer_details?.email || meta.gift_purchaser_email || null;
  const issued = await issueGiftCard({
    sessionId: session.id,
    amountUsd,
    source: "purchase",
    purchaserEmail,
    purchaserName: meta.gift_sender_name || session.customer_details?.name || null,
    recipientEmail: meta.gift_recipient_email || purchaserEmail,
    recipientName: meta.gift_recipient_name || null,
    message: meta.gift_message || null,
  });
  if (issued.created && issued.code) {
    try {
      await sendGiftCardEmails({
        code: issued.code,
        amountUsd,
        purchaserEmail,
        purchaserName: meta.gift_sender_name || session.customer_details?.name || null,
        recipientEmail: meta.gift_recipient_email || null,
        recipientName: meta.gift_recipient_name || null,
        message: meta.gift_message || null,
      });
      await markGiftCardDelivered(issued.cardId);
    } catch (error) {
      console.error("AMB gift card email failed", { sessionId: session.id, error: error instanceof Error ? error.message : "unknown" });
    }
  }
  return issued;
}
