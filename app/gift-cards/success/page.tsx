import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Header } from "../../components";
import { getStripe } from "../../stripe-server";
import { fulfillGiftCardSession, isGiftCardSession, sessionIsPaid } from "../fulfill";
import "../gift-cards.css";

export const metadata: Metadata = { title: "Gift Card Confirmed", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<{ session_id?: string }> };

async function confirm(sessionId?: string) {
  const stripe = getStripe();
  if (!stripe || !sessionId?.startsWith("cs_")) return null;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!isGiftCardSession(session)) return null;
    if (!sessionIsPaid(session)) return { paid: false as const };
    // O webhook normalmente já emitiu; aqui é a segunda garantia (idempotente).
    const issued = await fulfillGiftCardSession(session);
    const meta = session.metadata || {};
    return {
      paid: true as const,
      amountUsd: Number(meta.gift_amount_usd),
      recipientEmail: meta.gift_recipient_email || "",
      recipientName: meta.gift_recipient_name || "",
      buyerEmail: session.customer_details?.email || "",
      code: issued?.code,
      last4: issued?.last4,
    };
  } catch (error) {
    console.error("AMB gift card confirmation failed", { error: error instanceof Error ? error.message : "unknown" });
    return null;
  }
}

export default async function GiftCardSuccessPage({ searchParams }: PageProps) {
  const { session_id: sessionId } = await searchParams;
  const result = await confirm(sessionId);
  return <main className="gc-page">
    <Header />
    <section className="gc-wrap gc-done">
      {!result ? <>
        <p className="gc-eyebrow">E-gift card</p>
        <h1>We couldn’t verify this order.</h1>
        <p>If you completed a payment, the gift card arrives by email in a few minutes. Questions? info@ambboutique.online</p>
        <Link className="gc-submit" href="/gift-cards">Back to gift cards</Link>
      </> : !result.paid ? <>
        <p className="gc-eyebrow">E-gift card</p>
        <h1>Your payment is processing</h1>
        <p>We’ll email the gift card as soon as the payment is confirmed.</p>
      </> : <>
        <p className="gc-eyebrow">Thank you</p>
        <h1>{result.recipientEmail ? `Your gift is on its way to ${result.recipientName || result.recipientEmail}` : "Your gift card is ready"}</h1>
        <p>{result.recipientEmail ? `We emailed the $${result.amountUsd} e-gift card to ${result.recipientEmail}` : `We emailed your $${result.amountUsd} e-gift card`}{result.buyerEmail ? ` and sent a copy to ${result.buyerEmail}.` : "."}</p>
        {result.code && <div className="gc-code"><span>Gift card code</span><code>{result.code}</code><small>Keep it private: anyone with the code can spend the balance.</small></div>}
        {!result.code && result.last4 && <p className="gc-note">Gift card ending {result.last4}. The full code is in the email.</p>}
        <div className="gc-done-actions"><Link className="gc-submit" href="/holiday">Continue shopping</Link><Link className="gc-link" href="/gift-cards">Send another gift card</Link></div>
      </>}
    </section>
    <Footer />
  </main>;
}
