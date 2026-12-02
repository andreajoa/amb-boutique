"use client";

// Carrinho do layout de fim de ano (prévia aprovada em 01/12/2026). Até 01/01/2027; em 02/01 volta o carrinho atual.
import { useMemo, useState } from "react";
import Link from "next/link";
import { Footer, Header, ProductCard } from "../components";
import { FIRST_ORDER_CODE, getDiscountState, markets, US_FREE_SHIPPING_THRESHOLD_USD } from "../commerce";
import { CartArrival, getCartLineThumbnail, GiftCardEntry, GiftCardTotals, useStore } from "../store-provider";
import { useSavedItems } from "../saved-items";
import { rankRecommendations } from "../recommendations";
import { holidayFontClass } from "./fonts";
import "./holiday-home.css";
import "./holiday-product.css";

export default function HolidayCart() {
  const { cart, cartCount, cartTotal, estimatedTotal, effectiveDiscountUsd, discount, lineOffers, hasIneligibleOfferItems, market, promoCode, setPromoCode, setOrderNote, formatMoney, updateQuantity, removeItem, checkout, checkoutError, getProductPreparationNotice, catalog, preferredCategories } = useStore();
  const { toggle, saved } = useSavedItems();
  const [draft, setDraft] = useState(promoCode);
  const [busy, setBusy] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const bySlug = useMemo(() => new Map(catalog.map((p) => [p.slug, p])), [catalog]);
  const reward = getDiscountState(cartTotal, nowMs, promoCode);
  const top = reward.tiers.at(-1)!;
  const shippingGap = Math.max(0, US_FREE_SHIPPING_THRESHOLD_USD - cartTotal);
  const welcome = promoCode.toUpperCase() === FIRST_ORDER_CODE;
  const addOns = useMemo(() => {
    if (!cart.length) return [];
    const anchors = cart.map((line) => bySlug.get(line.slug)).filter((p): p is NonNullable<typeof p> => Boolean(p));
    return rankRecommendations(catalog, cart.map((line) => line.slug), preferredCategories, anchors).slice(0, 3);
  }, [cart, bySlug, catalog, preferredCategories]);

  const applyCode = () => setPromoCode(draft);
  const go = async () => { setBusy(true); try { await checkout(); } finally { setBusy(false); } };

  return <main className={`hw-page ${holidayFontClass}`}>
    <Header />
    <div className="hw-wrap">
      <div className="hw-cart-top">
        <h1>Your bag <span>({cartCount} item{cartCount === 1 ? "" : "s"})</span></h1>
        <Link className="hw-u-link" href="/holiday">Continue shopping</Link>
      </div>

      {cart.length ? <div className="hw-cart">
        <div className="hw-lines">
          <div className="hw-reward">
            <p>{reward.next
              ? reward.percent
                ? <>Add <b>{formatMoney(reward.amountToNextUsd)}</b> to save {reward.next.percent}% (you&apos;re saving {reward.percent}% now)</>
                : <>Add <b>{formatMoney(reward.amountToNextUsd)}</b> to unlock <b>{reward.tiers[0].percent}% off</b> with Spend &amp; Save</>
              : <>You unlocked the maximum <b>{top.percent}% off</b> with Spend &amp; Save</>}</p>
            <div className="hw-meter">
              <div className="hw-meter-bar"><i style={{ width: `${reward.progress}%` }}/></div>
              <div className="hw-meter-ticks">{reward.tiers.map((tier) => <span key={tier.threshold} className={cartTotal >= tier.threshold ? "hit" : ""}>{formatMoney(tier.threshold).replace(/\.00$/, "")} · {tier.percent}%</span>)}</div>
            </div>
            <div className="hw-ship-note">{market === "US"
              ? shippingGap > 0 ? <span>Add <b>{formatMoney(shippingGap)}</b> for free US delivery.</span> : <span>You&apos;ve unlocked <b>free US delivery</b>.</span>
              : <span>Tracked delivery to {markets[market].country} is calculated at checkout.</span>}</div>
          </div>

          <ul className="hw-list">{cart.map((line) => {
            const product = bySlug.get(line.slug);
            const thumb = getCartLineThumbnail(line, product);
            const offer = lineOffers[line.id];
            const full = line.price * line.quantity;
            const discounted = offer && !offer.excluded && offer.discountedLineUsd < full - 0.004 ? offer.discountedLineUsd : null;
            const prep = getProductPreparationNotice(line.slug);
            const href = `/products/${line.slug}${line.heelHeightCm ? `?heel=${line.heelHeightCm}` : ""}`;
            return <li className="hw-line" key={line.id}>
              <Link href={href} className={`hw-line-im sheet-${line.sheet} q${line.quadrant}`} style={thumb.style} aria-label={line.name}/>
              <div className="hw-line-meta">
                <Link href={href}>{line.name}</Link>
                <span className="hw-muted">Size: {line.size} · Color: {line.color}{line.heelHeightCm ? ` · Heel: ${line.heelHeightCm} cm` : ""}</span>
                <span className="hw-muted">{formatMoney(line.price)} each</span>
                {prep && <span className="hw-muted">{prep}</span>}
                {line.offer && <span className="hw-tag">Private offer</span>}
                {offer?.excluded && <span className="hw-tag">Excluded from automatic offers</span>}
                <div className="hw-ctrls">
                  <div className="hw-qty"><button type="button" onClick={() => updateQuantity(line.id, line.quantity - 1)} aria-label={`Decrease ${line.name} quantity`}>−</button><output aria-live="polite">{line.quantity}</output><button type="button" onClick={() => updateQuantity(line.id, line.quantity + 1)} aria-label={`Increase ${line.name} quantity`}>+</button></div>
                </div>
                <div className="hw-links">
                  {!saved.includes(line.slug) && <button type="button" onClick={() => { toggle(line.slug); removeItem(line.id); }}>Save for later</button>}
                  <button type="button" onClick={() => removeItem(line.id)}>Remove</button>
                </div>
              </div>
              <div className="hw-amt">
                <b>{formatMoney(discounted ?? full)}</b>
                {discounted !== null && <><s>{formatMoney(full)}</s><small>−{offer!.approvedPercent}%</small></>}
              </div>
            </li>;
          })}</ul>

          {addOns.length > 0 && <div className="hw-addon">
            <h3>Finish the look</h3>
            <div className="hw-grid">{addOns.map((item) => <ProductCard key={item.slug} product={item} compact/>)}</div>
          </div>}
        </div>

        <aside className="hw-summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <div className="hw-rows">
            <div><span>Subtotal</span><span>{formatMoney(cartTotal)}</span></div>
            {effectiveDiscountUsd > 0 && <div className="disc"><span>{welcome && reward.percent < 10 ? `Welcome offer (${FIRST_ORDER_CODE})` : `Spend & Save${reward.percent ? ` (${reward.percent}%)` : ""}`}</span><span>−{formatMoney(effectiveDiscountUsd)}</span></div>}
            <div><span>{market === "US" ? "US delivery" : "Delivery"}</span><span>{market === "US" ? (shippingGap > 0 ? "From $9.95" : "Free") : "At checkout"}</span></div>
            <div className="total"><span>Estimated total</span><span>{formatMoney(estimatedTotal)}</span></div>
          </div>
          <CartArrival className="hw-small hw-cart-arrival"/>
          <GiftCardTotals estimatedTotalUsd={estimatedTotal}/>
          <form className="hw-promo-f" onSubmit={(e) => { e.preventDefault(); applyCode(); }}>
            <label htmlFor="hw-cart-code" className="sr-only">Promo code</label>
            <input id="hw-cart-code" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Promo code" autoComplete="off" autoCapitalize="characters" spellCheck={false}/>
            <button type="submit">{promoCode && promoCode === draft.trim().toUpperCase() ? "Applied" : "Apply"}</button>
          </form>
          <p className={`hw-promo-msg${promoCode ? " ok" : ""}`} aria-live="polite">{promoCode ? `${promoCode} is ready. The single best eligible discount is used; offers don't stack.` : ""}</p>
          <GiftCardEntry idPrefix="hw-cart"/>
          <label className="hw-small" htmlFor="hw-note" style={{ display: "grid", gap: 6 }}>Add a note to your order<textarea id="hw-note" rows={2} onChange={(e) => setOrderNote(e.target.value)} style={{ font: "inherit", fontSize: 16, border: "1px solid var(--hw-rule)", padding: 10, background: "#fff" }}/></label>
          {hasIneligibleOfferItems && <p className="hw-small">Some items are excluded from automatic offers. <Link href="/holiday" style={{ textDecoration: "underline" }}>Shop eligible {discount.blackFriday ? "Black Friday" : "holiday"} pieces</Link>.</p>}
          <button type="button" className="hw-btn hw-btn-ink" onClick={go} disabled={busy}>{busy ? "Opening secure checkout…" : "Secure checkout"}</button>
          {checkoutError && <p className="hw-checkout-msg" role="alert">{checkoutError}</p>}
          <p className="hw-small">Estimated total. Taxes, duties and the final discount are confirmed at checkout. Apple Pay and Google Pay appear at checkout on supported devices.</p>
          <div className="hw-cards" aria-label="Accepted payments"><span>VISA</span><span>Mastercard</span><span>AMEX</span><span>Apple Pay</span></div>
          <div className="hw-assure">
            <div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/></svg><span>Easy returns within 30 days</span></div>
            <div><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="11" width="12" height="9" rx="1"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg><span>Secure, encrypted payment by Stripe</span></div>
            <div><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg><span>Have an AMB e-gift card? Enter it above.</span></div>
          </div>
        </aside>
      </div> : <div className="hw-empty" style={{ marginBottom: 80 }}>
        <h2>Your bag is waiting</h2>
        <p>Velvet, sequins and satin for every holiday invitation.</p>
        <div><Link className="hw-btn hw-btn-ink" href="/holiday">Shop the holiday edit</Link><Link className="hw-btn hw-btn-outline" href="/gift-cards">Send an e-gift card</Link></div>
      </div>}
    </div>
    <Footer />
  </main>;
}
