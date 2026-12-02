"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ProductCard, type ProductCardProduct } from "../components";
import type { Product } from "../data";
import { productPrice } from "../product-pricing";
import { getDiscountState } from "../commerce";
import { useStore } from "../store-provider";

/* Contagem até o último dia de pedido para o Réveillon nos EUA. Some sozinha depois do prazo. */
export function HolidayCountdown({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (now === null || now >= endsAt) return null;
  const total = Math.floor((endsAt - now) / 1000);
  const parts = [["Days", Math.floor(total / 86400)], ["Hrs", Math.floor((total % 86400) / 3600)], ["Min", Math.floor((total % 3600) / 60)], ["Sec", total % 60]] as const;
  return <section className="hw-countdown" aria-label="New Year's Eve delivery cut-off">
    <div className="hw-wrap">
      <p>Order by <b>December 3</b> and US orders arrive by New Year&apos;s Eve</p>
      <div className="hw-timer" role="timer">{parts.map(([label, value]) => <span key={label}><b>{String(value).padStart(2, "0")}</b><small>{label}</small></span>)}</div>
    </div>
  </section>;
}

/* Carrossel de promo cards com setas (rolagem por toque no celular). */
export function PromoRail({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const sync = () => setEdges({ start: rail.scrollLeft < 4, end: rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4 });
    sync();
    rail.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => { rail.removeEventListener("scroll", sync); window.removeEventListener("resize", sync); };
  }, []);
  const step = (direction: 1 | -1) => {
    const rail = railRef.current;
    const card = rail?.querySelector<HTMLElement>(".hw-promo");
    rail?.scrollBy({ left: direction * (card ? card.getBoundingClientRect().width + 20 : rail.clientWidth), behavior: "smooth" });
  };
  return <section className="hw-section hw-tight" id="offers">
    <div className="hw-wrap">
      <div className="hw-rail-head">
        <div><p className="hw-eyebrow hw-berry">{eyebrow}</p><h2>{title}</h2></div>
        <div className="hw-arrows">
          <button type="button" aria-label="Previous offers" disabled={edges.start} onClick={() => step(-1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg></button>
          <button type="button" aria-label="Next offers" disabled={edges.end} onClick={() => step(1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>
        </div>
      </div>
      <div className="hw-rail" ref={railRef} tabIndex={0} aria-label="Holiday offers">{children}</div>
    </div>
  </section>;
}

export function CopyCode({ code }: { code: string }) {
  const [status, setStatus] = useState("New customers only. Offers don't combine: the best one applies.");
  const { setPromoCode } = useStore();
  return <>
    <div className="hw-code-row"><code>{code}</code><button type="button" onClick={async () => {
      setPromoCode(code);
      try { await navigator.clipboard.writeText(code); setStatus("Copied and added to your bag."); } catch { setStatus("Added to your bag."); }
    }}>Use code</button></div>
    <p className="hw-code-status" aria-live="polite">{status}</p>
  </>;
}

/* Guia de presentes por faixa de preço. */
export function GiftGuide({ products }: { products: ProductCardProduct[] }) {
  const filters = [["all", "All"], ["50", "Under $50"], ["100", "Under $100"], ["100plus", "$100 & up"]] as const;
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const shown = useMemo(() => products.filter((product) => {
    const price = product.price;
    return filter === "all" || (filter === "50" && price < 50) || (filter === "100" && price < 100) || (filter === "100plus" && price >= 100);
  }).slice(0, 8), [products, filter]);
  const more = filter === "50" ? "/holiday/gifts-under-50" : filter === "100" ? "/holiday/gifts-under-100" : filter === "100plus" ? "/holiday/gifts-100-and-up" : "/holiday/gifts-for-her";
  return <section className="hw-section hw-tight" id="gifts">
    <div className="hw-wrap">
      <div className="hw-head">
        <div><p className="hw-eyebrow hw-berry">The gift guide</p><h2>Gifts by price</h2></div>
        <div className="hw-filters" role="group" aria-label="Filter by price">
          {filters.map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
        </div>
      </div>
      <div className="hw-grid">{shown.map((product) => <ProductCard key={product.slug} product={product} compact />)}</div>
      <div className="hw-more"><Link className="hw-u-link" href={more}>See all gifts</Link><Link className="hw-u-link" href="/gift-cards">Or send an e-gift card</Link></div>
    </div>
  </section>;
}

type LookItem = { product: Product; defaultSize: string; on: boolean };

/* "Complete the look": escolhe tamanho, vê a barra de desconto subir e põe tudo na sacola. */
export function CompleteTheLook({ image, items }: { image: string; items: LookItem[] }) {
  const { addItems, openCart, formatMoney } = useStore();
  const [state, setState] = useState(() => items.map((item) => ({ on: item.on, size: item.defaultSize })));
  const chosen = items.map((item, index) => ({ ...item, ...state[index] })).filter((item) => item.on);
  const subtotal = chosen.reduce((sum, item) => sum + productPrice(item.product, item.size), 0);
  const reward = getDiscountState(subtotal);
  const tiers = reward.tiers;
  const top = tiers.at(-1)!;
  const current = [...tiers].reverse().find((tier) => subtotal >= tier.threshold);
  const next = tiers.find((tier) => subtotal < tier.threshold);
  const total = current ? subtotal * (1 - current.percent / 100) : subtotal;
  return <section className="hw-section hw-tight" aria-label="Complete the look">
    <div className="hw-wrap hw-look">
      <div className="hw-look-img"><Image src={image} alt="Model in the Evelisse emerald velvet mini dress" fill sizes="(max-width: 1080px) 100vw, 50vw" /></div>
      <div className="hw-look-copy">
        <p className="hw-eyebrow hw-berry">Complete the look</p>
        <h2>Christmas Eve, head to toe</h2>
        <ul className="hw-look-list">
          {items.map((item, index) => {
            const sizes = item.product.sizes?.length ? item.product.sizes : ["One Size"];
            return <li key={item.product.slug}>
              <input type="checkbox" checked={state[index].on} aria-label={`Include ${item.product.name}`} onChange={(event) => setState((prev) => prev.map((entry, i) => i === index ? { ...entry, on: event.target.checked } : entry))}/>
              <span className="hw-look-thumb"><Image src={item.product.images![0]} alt="" fill sizes="64px" /></span>
              <span className="hw-look-name"><Link href={`/products/${item.product.slug}`}>{item.product.name}</Link>
                {sizes.length > 1 ? <select aria-label={`Size for ${item.product.name}`} value={state[index].size} onChange={(event) => setState((prev) => prev.map((entry, i) => i === index ? { ...entry, size: event.target.value } : entry))}>{sizes.map((size) => <option key={size}>{size}</option>)}</select> : <small>One size</small>}
              </span>
              <b>{formatMoney(productPrice(item.product, state[index].size))}</b>
            </li>;
          })}
        </ul>
        <div className="hw-look-total"><span>Look total</span><span>{current && <s>{formatMoney(subtotal)}</s>}<b>{formatMoney(total)}</b></span></div>
        <div className="hw-meter">
          <div className="hw-meter-bar"><i style={{ width: `${Math.min(100, (subtotal / top.threshold) * 100)}%` }} /></div>
          <div className="hw-meter-ticks">{tiers.map((tier) => <span key={tier.threshold} className={subtotal >= tier.threshold ? "hit" : ""}>${tier.threshold}</span>)}</div>
          <p>{next ? <>Add <b>{formatMoney(next.threshold - subtotal)}</b> to save {next.percent}%{current ? ` (you're saving ${current.percent}% now)` : ""}.</> : <>You&apos;ve unlocked our best offer: <b>{top.percent}% off</b>.</>}</p>
        </div>
        <button type="button" className="hw-btn hw-btn-ink hw-block" disabled={!chosen.length} onClick={() => {
          addItems(chosen.map((item) => ({ product: item.product, options: { size: item.size, color: item.product.colorNames?.[0] || "Selected", quantity: 1 } })));
          openCart();
        }}>Add the look to bag</button>
        <small className="hw-fine">Savings are applied automatically at checkout on eligible pieces. Offers don&apos;t combine: the best one applies.</small>
      </div>
    </div>
  </section>;
}

/** Preço na moeda escolhida pelo cliente (USD, CAD, GBP, AUD, NZD). */
export function Money({ usd }: { usd: number }) {
  const { formatMoney } = useStore();
  return <span suppressHydrationWarning>{formatMoney(usd)}</span>;
}
