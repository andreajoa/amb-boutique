"use client";

import Link from "next/link";
import { Footer, Header } from "../components";
import { CartRewards } from "../cart-rewards";
import { CartArrival, getCartLineThumbnail, GiftCardEntry, GiftCardTotals, useStore } from "../store-provider";
import { useHolidayWindow } from "../holiday-window/holiday-menu";
import HolidayCart from "../holiday-window/holiday-cart";
import { useValentineWindow } from "../valentine-window/valentine-context";
import ValentineCart from "../valentine-window/valentine-cart";

export default function CartPage() {
  const { cart, cartTotal, estimatedTotal, effectiveDiscountUsd, discount, lineOffers, hasIneligibleOfferItems, market, promoCode, formatMoney, updateQuantity, removeItem, checkout, checkoutError, getProductPreparationNotice } = useStore();
  const valentineWindow = useValentineWindow();
  const holidayWindow = useHolidayWindow() && !valentineWindow;
  // Até 01/01/2027: sacola de fim de ano. De 02/01 a 14/02/2027: sacola de Valentine's Day. Em 15/02 volta esta sacola.
  if (valentineWindow) return <ValentineCart />;
  if (holidayWindow) return <HolidayCart />;

  return <main>
    <Header/>
    <section className="info-hero compact-hero"><p>YOUR SELECTION</p><h1>Shopping Bag</h1></section>
    <section className="cart-page shell">
      {cart.length ? <div className="cart-page-grid">
        <div className="cart-page-lines">{cart.map((line) => {
          const thumbnail = getCartLineThumbnail(line);
          const preparationNotice = getProductPreparationNotice(line.slug);
          const lineOffer = lineOffers[line.id];
          return <article key={line.id}>
            <div className={`cart-page-image${thumbnail.isSprite ? " sprite-media" : ""}${thumbnail.hasImage ? "" : ` sheet-${line.sheet} q${line.quadrant}`}`} style={thumbnail.style} role="img" aria-label={line.name}/>
            <div><Link href={`/products/${line.slug}`}><h2>{line.name}</h2></Link><p>Size: {line.size}<br/>Color: {line.color}</p>{preparationNotice && <p data-preparation-notice>{preparationNotice}</p>}{line.offer && <span className="offer-label">Private offer</span>}{lineOffer?.excluded && <span className="offer-excluded">Excluded from automatic offers</span>}<div className="inline-quantity"><button type="button" onClick={() => updateQuantity(line.id, line.quantity - 1)} aria-label={`Decrease ${line.name} quantity`}>−</button><span>{line.quantity}</span><button type="button" onClick={() => updateQuantity(line.id, line.quantity + 1)} aria-label={`Increase ${line.name} quantity`}>+</button></div><button type="button" className="remove-link" onClick={() => removeItem(line.id)}>Remove</button></div>
            <strong>{formatMoney(line.price * line.quantity)}</strong>
          </article>;
        })}</div>
        <aside className="order-summary"><h2>Order Summary</h2><CartRewards subtotalUsd={cartTotal} market={market} promoCode={promoCode}/><p><span>Subtotal</span><strong>{formatMoney(cartTotal)}</strong></p>{effectiveDiscountUsd > 0 && <p className="discount-line"><span>Best eligible offer</span><strong>−{formatMoney(effectiveDiscountUsd)}</strong></p>}<p className="summary-total"><span>Estimated total</span><strong>{formatMoney(estimatedTotal)}</strong></p><GiftCardTotals estimatedTotalUsd={estimatedTotal}/><GiftCardEntry idPrefix="cart"/><p><span>Shipping</span><span>Calculated at checkout</span></p><CartArrival/><p><span>Estimated taxes</span><span>Calculated at checkout</span></p>{hasIneligibleOfferItems && <p className="offer-excluded-note"><span>Some items in your bag are excluded from automatic offers. <Link href="/holiday">Shop eligible {discount.blackFriday ? "Black Friday" : "Holiday"} pieces</Link>.</span></p>}<button type="button" className="checkout-button" onClick={checkout}>Secure Checkout</button>{checkoutError && <p className="form-message error" role="alert">{checkoutError}</p>}<small>Secure payments · 30-day return requests</small></aside>
      </div> : <div className="empty-cart page-empty"><h2>Your bag is waiting.</h2><p>Explore the newest AMB silhouettes and finishing touches.</p><Link href="/collections" className="button dark">Shop New Arrivals</Link></div>}
    </section>
    <Footer/>
  </main>;
}
