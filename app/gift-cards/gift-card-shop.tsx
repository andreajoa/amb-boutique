"use client";

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useStore } from "../store-provider";

type Props = { publishableKey: string; amounts: number[]; min: number; max: number };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function CardFace({ amount, to, from }: { amount: number; to?: string; from?: string }) {
  return <div className="gc-face" aria-hidden="true">
    <svg className="gc-lights" viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M0 4 Q75 34 150 4 T300 4"/>{[20, 48, 78, 108, 134, 168, 196, 226, 254, 282].map((x, i) => <circle key={x} cx={x} cy={[11, 19, 22, 18, 9, 10, 19, 22, 17, 9][i]} r="3"/>)}</svg>
    <span className="gc-mark">AMB<small>BOUTIQUE</small></span>
    <span className="gc-amount">${amount}</span>
    <span className="gc-kind">E-gift card</span>
    {(to || from) && <span className="gc-names">{to ? `For ${to}` : ""}{to && from ? " · " : ""}{from ? `From ${from}` : ""}</span>}
  </div>;
}

export function GiftCardShop({ publishableKey, amounts, min, max }: Props) {
  const { market, formatMoney, visitorId, giftCard, applyGiftCard } = useStore();
  const [amount, setAmount] = useState(100);
  const [custom, setCustom] = useState("");
  const [sendToMe, setSendToMe] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [clientSecret, setClientSecret] = useState("");
  const stripePromise = useMemo(() => (publishableKey ? loadStripe(publishableKey) : null), [publishableKey]);

  const [balanceCode, setBalanceCode] = useState("");
  const [balance, setBalance] = useState<{ text: string; ok: boolean } | null>(null);
  const [checking, setChecking] = useState(false);

  const customValue = Number(custom);
  const effectiveAmount = custom ? customValue : amount;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!Number.isInteger(effectiveAmount) || effectiveAmount < min || effectiveAmount > max) return setError(`Choose a whole-dollar amount between $${min} and $${max}.`);
    if (!sendToMe && !EMAIL.test(recipientEmail.trim())) return setError("Enter the recipient's email address.");
    if (!sendToMe && !senderName.trim()) return setError("Add your name so they know who it's from.");
    setBusy(true);
    try {
      const response = await fetch("/api/gift-cards/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountUsd: effectiveAmount, sendToMe, recipientName, recipientEmail, senderName, message, market, visitorId }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.clientSecret) throw new Error(result.error || "Secure checkout could not be started.");
      setClientSecret(result.clientSecret);
      requestAnimationFrame(() => document.getElementById("gc-pay")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Secure checkout could not be started.");
    } finally {
      setBusy(false);
    }
  }

  async function checkBalance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!balanceCode.trim()) return;
    setChecking(true);
    try {
      const response = await fetch("/api/gift-cards/balance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: balanceCode }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) setBalance({ ok: false, text: result.error || "We couldn't find that gift card." });
      else setBalance({ ok: true, text: `Gift card ending ${result.last4}: ${formatMoney(result.balanceUsd)} available of ${formatMoney(result.initialUsd)}.` });
    } catch {
      setBalance({ ok: false, text: "We couldn't check that gift card. Please try again." });
    } finally {
      setChecking(false);
    }
  }

  return <>
    <section className="gc-hero">
      <div className="gc-wrap gc-hero-grid">
        <div className="gc-hero-copy">
          <p className="gc-eyebrow">The perfect last-minute gift</p>
          <h1>The AMB <i>e-gift card</i></h1>
          <p>Delivered by email in minutes, with your personal note. She chooses the dress, the bag or the heels. No expiry, no fees.</p>
          <ul className="gc-points">
            <li>From ${min} to ${max}</li>
            <li>Arrives in minutes, even on Christmas Eve</li>
            <li>Use it on any piece, alongside our offers</li>
          </ul>
        </div>
        <CardFace amount={Number.isFinite(effectiveAmount) && effectiveAmount > 0 ? effectiveAmount : amount} to={sendToMe ? undefined : recipientName.trim()} from={sendToMe ? undefined : senderName.trim()} />
      </div>
    </section>

    {!clientSecret ? <section className="gc-wrap gc-build">
      <form className="gc-form" onSubmit={submit} noValidate>
        <fieldset>
          <legend>1. Choose an amount</legend>
          <div className="gc-amounts" role="group" aria-label="Gift card amount">
            {amounts.map((value) => <button type="button" key={value} aria-pressed={!custom && amount === value} onClick={() => { setAmount(value); setCustom(""); }}>${value}</button>)}
          </div>
          <label className="gc-field gc-custom"><span>Or another amount (US$ {min}–{max})</span><input inputMode="numeric" pattern="[0-9]*" value={custom} onChange={(event) => setCustom(event.target.value.replace(/[^0-9]/g, "").slice(0, 3))} placeholder="e.g. 120"/></label>
          {market !== "US" && <p className="gc-note">Charged in your currency: {formatMoney(effectiveAmount || amount)}. The card holds US$ {effectiveAmount || amount}.</p>}
        </fieldset>
        <fieldset>
          <legend>2. Who is it for?</legend>
          <div className="gc-toggle" role="radiogroup" aria-label="Delivery">
            <button type="button" role="radio" aria-checked={!sendToMe} onClick={() => setSendToMe(false)}>Email it to someone</button>
            <button type="button" role="radio" aria-checked={sendToMe} onClick={() => setSendToMe(true)}>Send it to me</button>
          </div>
          {!sendToMe && <div className="gc-grid">
            <label className="gc-field"><span>Recipient&apos;s name</span><input value={recipientName} onChange={(event) => setRecipientName(event.target.value)} autoComplete="off" maxLength={80}/></label>
            <label className="gc-field"><span>Recipient&apos;s email *</span><input type="email" value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} autoComplete="off" inputMode="email" maxLength={200} required/></label>
            <label className="gc-field"><span>Your name *</span><input value={senderName} onChange={(event) => setSenderName(event.target.value)} autoComplete="name" maxLength={80} required/></label>
          </div>}
          {sendToMe && <p className="gc-note">We email the code to the address you enter at payment, ready to print or forward.</p>}
          <label className="gc-field"><span>Personal message (optional)</span><textarea rows={3} value={message} onChange={(event) => setMessage(event.target.value.slice(0, 300))} placeholder="Merry Christmas! Pick something beautiful."/><small>{message.length}/300</small></label>
        </fieldset>
        {error && <p className="form-message error" role="alert">{error}</p>}
        <button className="gc-submit" type="submit" disabled={busy}>{busy ? "Preparing secure payment…" : `Continue to payment · ${formatMoney(effectiveAmount || amount)}`}</button>
        <p className="gc-fine">Secure payment by Stripe. The card is emailed right after payment. Gift cards can&apos;t be returned or exchanged for cash, except where required by law.</p>
      </form>
    </section> : <section className="gc-wrap gc-pay" id="gc-pay">
      <div className="gc-pay-head"><h2>Secure payment</h2><button type="button" onClick={() => setClientSecret("")}>Edit gift card</button></div>
      {stripePromise ? <div className="stripe-checkout-frame"><EmbeddedCheckoutProvider key={clientSecret} stripe={stripePromise} options={{ clientSecret }}><EmbeddedCheckout/></EmbeddedCheckoutProvider></div> : <p className="form-message error">Payments are temporarily unavailable.</p>}
    </section>}

    <section className="gc-wrap gc-how">
      <div><b>1</b><h3>Choose and personalize</h3><p>Pick an amount and add a note. Send it now or to yourself to give in person.</p></div>
      <div><b>2</b><h3>Delivered in minutes</h3><p>The code arrives by email right after payment, with a copy for you.</p></div>
      <div><b>3</b><h3>She shops the edit</h3><p>She enters the code in her bag before checkout. Any balance stays on the card.</p></div>
    </section>

    <section className="gc-balance" id="balance">
      <div className="gc-wrap">
        <div>
          <p className="gc-eyebrow">Already have one?</p>
          <h2>Check your balance</h2>
        </div>
        <form onSubmit={checkBalance}>
          <label className="sr-only" htmlFor="gc-balance-code">Gift card code</label>
          <input id="gc-balance-code" value={balanceCode} onChange={(event) => setBalanceCode(event.target.value.toUpperCase())} placeholder="AMB-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false}/>
          <button type="submit" disabled={checking}>{checking ? "Checking…" : "Check"}</button>
        </form>
        {balance && <p className={balance.ok ? "gc-balance-ok" : "form-message error"} role="status">{balance.text}{balance.ok && !giftCard && <> <button type="button" className="gc-link" onClick={async () => { const result = await applyGiftCard(balanceCode); setBalance({ ok: result.ok, text: result.ok ? "Added to your bag. It will be applied at checkout." : result.error || "Please try again." }); }}>Use it in my bag</button></>}</p>}
        <p className="gc-fine">Questions? <Link href="/contact">Contact us</Link> or email <a href="mailto:info@ambboutique.online" suppressHydrationWarning>info@ambboutique.online</a>.</p>
      </div>
    </section>
  </>;
}
