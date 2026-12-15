"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Footer, Header, ProductCard } from "../components";
import {
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  getDiscountState,
  markets,
  US_FREE_SHIPPING_THRESHOLD_USD,
} from "../commerce";
import { CartArrival, getCartLineThumbnail, GiftCardEntry, GiftCardTotals, useStore } from "../store-provider";
import { useSavedItems } from "../saved-items";
import { rankRecommendations } from "../recommendations";
import { holidayFontClass } from "../holiday-window/fonts";
import "./valentine-home.css";
import "./valentine-product.css";

/**
 * Sacola de Valentine's Day (ativa automaticamente de 02/01/2027 a 14/02/2027 e durante a revisão de prévia).
 * Conectada 100% ao motor real da loja: Spend & Save progressivo (5%–25%), código AMBWELCOME10,
 * e-gift cards AMB-XXXX, cálculo real de chegada e Stripe Embedded Checkout criptografado.
 */
export default function ValentineCart() {
  const {
    cart,
    cartCount,
    cartTotal,
    estimatedTotal,
    effectiveDiscountUsd,
    lineOffers,
    hasIneligibleOfferItems,
    market,
    promoCode,
    setPromoCode,
    setOrderNote,
    formatMoney,
    updateQuantity,
    removeItem,
    checkout,
    checkoutError,
    getProductPreparationNotice,
    catalog,
    preferredCategories,
  } = useStore();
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
    const anchors = cart
      .map((line) => bySlug.get(line.slug))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    return rankRecommendations(
      catalog,
      cart.map((line) => line.slug),
      preferredCategories,
      anchors,
    ).slice(0, 3);
  }, [cart, bySlug, catalog, preferredCategories]);

  const applyCode = () => setPromoCode(draft);
  const go = async () => {
    setBusy(true);
    try {
      await checkout();
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={`vw-page vw-cart-page ${holidayFontClass}`}>
      <Header />
      <div className="vw-wrap">
        <div className="vw-cart-top">
          <h1>
            Your Valentine bag{" "}
            <span>
              ({cartCount} item{cartCount === 1 ? "" : "s"})
            </span>
          </h1>
          <Link className="vw-u-link" href="/valentine">
            Continue shopping the Valentine edit
          </Link>
        </div>

        {cart.length ? (
          <div className="vw-cart">
            <div className="vw-lines">
              <div className="vw-reward">
                <p suppressHydrationWarning>
                  {reward.next ? (
                    reward.percent ? (
                      <>
                        Add <b>{formatMoney(reward.amountToNextUsd)}</b> to unlock{" "}
                        <b>{reward.next.percent}% off</b> (you&apos;re saving <b>{reward.percent}%</b> automatically now)
                      </>
                    ) : (
                      <>
                        Add <b>{formatMoney(reward.amountToNextUsd)}</b> to unlock{" "}
                        <b>{reward.tiers[0].percent}% off</b> with automatic Spend &amp; Save
                      </>
                    )
                  ) : (
                    <>
                      ♥ You unlocked the maximum <b>{top.percent}% off</b> with Spend &amp; Save
                    </>
                  )}
                </p>
                <div className="vw-meter">
                  <div className="vw-meter-bar">
                    <i style={{ width: `${reward.progress}%` }} />
                  </div>
                  <div className="vw-meter-ticks">
                    {reward.tiers.map((tier) => (
                      <span
                        key={tier.threshold}
                        className={cartTotal >= tier.threshold ? "hit" : ""}
                        suppressHydrationWarning
                      >
                        {formatMoney(tier.threshold).replace(/\.00$/, "")} · {tier.percent}%
                      </span>
                    ))}
                  </div>
                </div>
                <div className="vw-ship-note" suppressHydrationWarning>
                  {market === "US" ? (
                    shippingGap > 0 ? (
                      <span>
                        Add <b>{formatMoney(shippingGap)}</b> for complimentary tracked U.S. shipping.
                      </span>
                    ) : (
                      <span>
                        ✓ You&apos;ve unlocked <b>complimentary tracked U.S. shipping</b>.
                      </span>
                    )
                  ) : (
                    <span>Tracked delivery to {markets[market].country} is calculated at checkout.</span>
                  )}
                </div>
              </div>

              <ul className="vw-list">
                {cart.map((line) => {
                  const product = bySlug.get(line.slug);
                  const thumb = getCartLineThumbnail(line, product);
                  const offer = lineOffers[line.id];
                  const full = line.price * line.quantity;
                  const discounted =
                    offer && !offer.excluded && offer.discountedLineUsd < full - 0.004
                      ? offer.discountedLineUsd
                      : null;
                  const prep = getProductPreparationNotice(line.slug);
                  const href = `/products/${line.slug}${line.heelHeightCm ? `?heel=${line.heelHeightCm}` : ""}`;
                  return (
                    <li className="vw-line" key={line.id}>
                      <Link
                        href={href}
                        className={`vw-line-im sheet-${line.sheet} q${line.quadrant}`}
                        style={thumb.style}
                        aria-label={line.name}
                      />
                      <div className="vw-line-meta">
                        <Link href={href}>{line.name}</Link>
                        <span className="vw-muted">
                          Size: {line.size} · Color: {line.color}
                          {line.heelHeightCm ? ` · Heel: ${line.heelHeightCm} cm` : ""}
                        </span>
                        <span className="vw-muted" suppressHydrationWarning>
                          {formatMoney(line.price)} each
                        </span>
                        {prep && <span className="vw-muted">{prep}</span>}
                        {line.offer && <span className="vw-tag">Private pairing offer</span>}
                        {offer?.excluded && <span className="vw-tag">Excluded from automatic offers</span>}
                        <div className="vw-ctrls">
                          <div className="vw-qty">
                            <button
                              type="button"
                              onClick={() => updateQuantity(line.id, line.quantity - 1)}
                              aria-label={`Decrease ${line.name} quantity`}
                            >
                              −
                            </button>
                            <output aria-live="polite">{line.quantity}</output>
                            <button
                              type="button"
                              onClick={() => updateQuantity(line.id, line.quantity + 1)}
                              aria-label={`Increase ${line.name} quantity`}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div className="vw-links">
                          {!saved.includes(line.slug) && (
                            <button
                              type="button"
                              onClick={() => {
                                toggle(line.slug);
                                removeItem(line.id);
                              }}
                            >
                              Save for later
                            </button>
                          )}
                          <button type="button" onClick={() => removeItem(line.id)}>
                            Remove
                          </button>
                        </div>
                      </div>
                      <div className="vw-amt" suppressHydrationWarning>
                        <b>{formatMoney(discounted ?? full)}</b>
                        {discounted !== null && (
                          <>
                            <s>{formatMoney(full)}</s>
                            <small>−{offer!.approvedPercent}%</small>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              {addOns.length > 0 && (
                <div className="vw-addon">
                  <h3>Finish her February 14 look</h3>
                  <div className="vw-grid">
                    {addOns.map((item) => (
                      <ProductCard key={item.slug} product={item} compact />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="vw-summary" aria-label="Order summary">
              <h2>Order summary</h2>
              <div className="vw-rows" suppressHydrationWarning>
                <div>
                  <span>Subtotal</span>
                  <span>{formatMoney(cartTotal)}</span>
                </div>
                {effectiveDiscountUsd > 0 && (
                  <div className="disc">
                    <span>
                      {welcome && reward.percent < FIRST_ORDER_DISCOUNT_PERCENT
                        ? `Welcome offer (${FIRST_ORDER_CODE})`
                        : `Spend & Save${reward.percent ? ` (${reward.percent}%)` : ""}`}
                    </span>
                    <span>−{formatMoney(effectiveDiscountUsd)}</span>
                  </div>
                )}
                <div>
                  <span>{market === "US" ? "U.S. tracked delivery" : "Tracked delivery"}</span>
                  <span>{market === "US" ? (shippingGap > 0 ? "From $9.95" : "Free") : "At checkout"}</span>
                </div>
                <div className="total">
                  <span>Estimated total</span>
                  <span>{formatMoney(estimatedTotal)}</span>
                </div>
              </div>

              <CartArrival className="vw-small" />
              <GiftCardTotals estimatedTotalUsd={estimatedTotal} />

              <form
                className="vw-promo-f"
                onSubmit={(e) => {
                  e.preventDefault();
                  applyCode();
                }}
              >
                <label htmlFor="vw-cart-code" className="sr-only">
                  Promo code
                </label>
                <input
                  id="vw-cart-code"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Promo code (e.g. ${FIRST_ORDER_CODE})`}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
                <button type="submit">
                  {promoCode && promoCode === draft.trim().toUpperCase() ? "Applied" : "Apply"}
                </button>
              </form>
              <p className={`vw-promo-msg${promoCode ? " ok" : ""}`} aria-live="polite">
                {promoCode
                  ? `${promoCode} is ready. Checkout automatically applies your single highest eligible saving.`
                  : ""}
              </p>

              <GiftCardEntry idPrefix="vw-cart" />

              <label className="vw-small" htmlFor="vw-note" style={{ display: "grid", gap: 6 }}>
                Add a gift or delivery note
                <textarea
                  id="vw-note"
                  rows={2}
                  placeholder="Optional Valentine note or order instructions"
                  onChange={(e) => setOrderNote(e.target.value)}
                  style={{
                    font: "inherit",
                    fontSize: 15,
                    border: "1px solid var(--vw-rule)",
                    padding: 10,
                    background: "#fff",
                  }}
                />
              </label>

              {hasIneligibleOfferItems && (
                <p className="vw-small">
                  Some items are excluded from automatic offers.{" "}
                  <Link href="/valentine" style={{ textDecoration: "underline", color: "#8c1528" }}>
                    Shop eligible Valentine pieces
                  </Link>
                  .
                </p>
              )}

              <button type="button" className="vw-btn vw-btn-checkout" onClick={go} disabled={busy}>
                {busy ? "Opening secure checkout…" : "Proceed to Secure Checkout"}
              </button>
              {checkoutError && (
                <p className="vw-checkout-msg" role="alert">
                  {checkoutError}
                </p>
              )}
              <p className="vw-small">
                Taxes, duties and final discounts are confirmed at encrypted Stripe checkout. Apple Pay and Google Pay
                appear automatically on supported devices.
              </p>
              <div className="vw-cards" aria-label="Accepted payment methods">
                <span>VISA</span>
                <span>Mastercard</span>
                <span>AMEX</span>
                <span>Apple Pay</span>
                <span>AMB Gift Card</span>
              </div>
              <div className="vw-assure">
                <div>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
                  </svg>
                  <span>Easy return requests within 30 days of delivery</span>
                </div>
                <div>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="6" y="11" width="12" height="9" rx="1" />
                    <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
                  </svg>
                  <span>256-bit encrypted checkout powered by Stripe</span>
                </div>
                <div>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="6" width="18" height="13" rx="2" />
                    <path d="M3 10h18" />
                  </svg>
                  <span>Need an instant gift? E-gift cards deliver in minutes</span>
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className="vw-empty">
            <h2>Your Valentine bag is waiting</h2>
            <p>
              Crimson blazer tailoring, soft blush winter knits, midnight wine rib-knits and quilted bags for February
              14.
            </p>
            <div>
              <Link className="vw-btn vw-btn-ink" href="/valentine">
                Shop the Valentine Edit
              </Link>
              <Link className="vw-btn vw-btn-outline-dark" href="/gift-cards">
                Send an E-Gift Card
              </Link>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}
