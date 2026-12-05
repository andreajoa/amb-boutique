"use client";

// Página de produto do layout de fim de ano (prévia aprovada pelo André em 01/12/2026).
// Só aparece até 01/01/2027; em 02/01 a página atual (product-detail.tsx) volta sozinha.
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Footer, Header, ProductCard, getDirectProductImage, getProductImageStyle } from "../components";
import type { Product } from "../data";
import { productPrice } from "../product-pricing";
import { stockForSize } from "../product-inventory";
import { getPreparationNotice } from "../product-fulfillment";
import type { ProductDeliveryWindows } from "../product-delivery-shared";
import { useStore } from "../store-provider";
import { SizeFinder, type SizeFinderTab } from "../size-finder";
import { ShoeSizeGuide } from "../shoe-size-guide";
import { estimateDeliveryWindow, recommendSizeForProduct } from "../fit-engine";
import { useFitProfile } from "../fit-profile";
import { createCompleteLook, rankRecommendations } from "../recommendations";
import { ProductReviews } from "../product-reviews";
import { getDiscountState, markets, US_FREE_SHIPPING_THRESHOLD_USD } from "../commerce";
import { useSavedItems } from "../saved-items";
import { holidayFontClass } from "./fonts";
import "./holiday-home.css";
import "./holiday-product.css";
import { productImageAlt } from "../product-image-alt";

const defaultSizes = ["2", "4", "6", "8", "10", "12"];
const fallbackColorNames = ["Ivory", "Black", "Camel"];

function crumbFor(product: Product) {
  const c = product.category;
  const map: Record<string, [string, string]> = {
    Dresses: ["Dresses", "/collections/dresses"], Bags: ["Bags", "/collections/bags"], Shoes: ["Shoes", "/collections/shoes"],
    Tops: ["Tops & Blouses", "/collections/tops-blouses"], Sets: ["Matching Sets", "/collections/sets"], Skirts: ["Skirts", "/collections/skirts"],
    Pants: ["Pants & Trousers", "/collections/pants"], Shorts: ["Shorts", "/collections/shorts"], Knitwear: ["Knitwear", "/collections/knitwear"],
    Rompers: ["Rompers & Playsuits", "/collections/rompers-playsuits"],
  };
  return map[c] || [c, "/collections"];
}

function Heart({ slug, name, category, className }: { slug: string; name: string; category: string; className: string }) {
  const { saved, toggle } = useSavedItems();
  const { trackEvent } = useStore();
  const isSaved = saved.includes(slug);
  return <button type="button" className={`${className}${isSaved ? " saved" : ""}`} aria-pressed={isSaved} aria-label={isSaved ? `Remove ${name} from saved pieces` : `Save ${name} for later`}
    onClick={() => { if (toggle(slug)) trackEvent("save_item", { slug, category, source: "product" }); }}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/></svg>
  </button>;
}

export default function HolidayProductDetail({ product, initialSize, initialHeelHeightCm, initialDeliveryWindows, answers }: {
  product: Product; initialSize?: string; initialHeelHeightCm?: number; initialDeliveryWindows?: ProductDeliveryWindows;
  /** Perguntas e guias da peça, renderizados no servidor (SEO/GEO), antes do rodapé. */
  answers?: React.ReactNode;
}) {
  const isShoe = product.category === "Shoes";
  const colors = product.colors.map((value, index) => ({ name: product.colorNames?.[index] || fallbackColorNames[index] || `Color ${index + 1}`, value }));
  const heelOptions = product.shoeVariants?.map((variant) => variant.heelHeightCm) || (product.heelHeightCm ? [product.heelHeightCm] : []);
  const initialHeel = initialHeelHeightCm !== undefined && heelOptions.includes(initialHeelHeightCm) ? initialHeelHeightCm : heelOptions[0];
  const [heelHeightCm, setHeelHeightCm] = useState<number | undefined>(initialHeel);
  const activeShoeVariant = product.shoeVariants?.find((variant) => variant.heelHeightCm === heelHeightCm);
  const sizes = activeShoeVariant?.sizes?.length ? activeShoeVariant.sizes : product.sizes?.length ? product.sizes : defaultSizes;
  const stockOf = (s: string) => stockForSize({ slug: product.slug, stock: activeShoeVariant?.stock ?? product.stock }, s);
  const soldOut = (s: string) => { const n = stockOf(s); return n !== undefined && n <= 0; };
  const firstAvailable = sizes.find((s) => !soldOut(s));
  const [size, setSize] = useState<string | null>(() => {
    if (initialSize && sizes.includes(initialSize) && !soldOut(initialSize)) return initialSize;
    return sizes.length === 1 && firstAvailable ? firstAvailable : null;
  });
  const [color, setColor] = useState(colors[0] || { name: "One color", value: "#ccc" });
  const [sizeMsg, setSizeMsg] = useState("");
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [fitModalTab, setFitModalTab] = useState<SizeFinderTab>("profile");
  const [fitModalOpen, setFitModalOpen] = useState(false);
  const [stickyOn, setStickyOn] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const buyRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const { addItem, formatMoney, preferredCategories, recordProductView, market, promoCode, catalog, getProductDeliveryWindow } = useStore();
  const { profile: fitProfile } = useFitProfile();

  const preparationNotice = getPreparationNotice(product);
  const pricingSize = size || sizes[Math.min(1, sizes.length - 1)];
  const price = productPrice(product, pricingSize);
  const deliveryRestricted = product.shipsToUsOnly && market !== "US";
  const allSoldOut = !firstAvailable;
  const unavailable = deliveryRestricted || allSoldOut;
  const supplierWindow = getProductDeliveryWindow(product.slug) ?? initialDeliveryWindows?.[market];
  const delivery = useMemo(() => estimateDeliveryWindow(market, { nowMs, preparationNotice, supplierWindow }), [market, nowMs, preparationNotice, supplierWindow]);
  const fitRec = useMemo(() => (!isShoe && fitProfile ? recommendSizeForProduct({ ...product, sizes }, fitProfile) : null), [isShoe, fitProfile, product, sizes]);
  const recommended = fitRec?.supported && !fitRec.isOneSize ? fitRec.recommendedSize : undefined;
  const reward = getDiscountState(price, nowMs, promoCode);
  const country = markets[market]?.country || "the United States";
  const [crumbLabel, crumbHref] = crumbFor(product);

  const completeLook = useMemo(() => createCompleteLook(product, catalog, preferredCategories), [product, catalog, preferredCategories]);
  const alsoLike = useMemo(() => {
    const picked = [...completeLook];
    if (picked.length < 4) {
      const more = rankRecommendations(catalog, [product.slug, ...picked.map((p) => p.slug)], [product.category, ...preferredCategories], [product]);
      for (const item of more) { if (picked.length >= 4) break; if (!picked.some((p) => p.slug === item.slug)) picked.push(item); }
    }
    return picked.slice(0, 4);
  }, [completeLook, catalog, product, preferredCategories]);
  const ctl = completeLook[0];

  const spriteCount = product.gallerySprite ? product.gallerySprite.columns * product.gallerySprite.rows : 0;
  const gallery: Array<string | undefined> = product.gallerySprite && product.images?.length === 1
    ? Array.from({ length: spriteCount }, () => product.images![0])
    : product.gallerySprite && product.images?.[1]
      ? Array.from({ length: 1 + spriteCount }, (_, index) => index === 0 ? product.images![0] : product.images![1])
      : product.images?.length ? product.images : [undefined];
  const go = (i: number) => { setZoom(null); setIdx((i + gallery.length) % gallery.length); };
  const isBag = product.category === "Bags";

  useEffect(() => { recordProductView(product); }, [product, recordProductView]);
  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setStickyOn(!entry.isIntersecting && entry.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const add = () => {
    if (unavailable) return;
    if (!size) { setSizeMsg("Please choose a size."); buyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    setSizeMsg("");
    addItem(product, { size, color: color.name, quantity: 1, heelHeightCm: isShoe ? (heelHeightCm ?? product.heelHeightCm) : undefined });
  };
  const selectHeel = (height: number) => {
    const next = product.shoeVariants?.find((variant) => variant.heelHeightCm === height);
    const nextSizes = next?.sizes?.length ? next.sizes : product.sizes?.length ? product.sizes : defaultSizes;
    setHeelHeightCm(height);
    if (size && !nextSizes.includes(size)) setSize(null);
  };

  const media = (i: number, sizesAttr: string, priority = false) => {
    const direct = gallery[i] ? getDirectProductImage(product, i) : undefined;
    if (direct) return <Image src={direct} alt={productImageAlt(product, direct, i)} fill sizes={sizesAttr} priority={priority} unoptimized={direct.startsWith("/editorial/")}/>;
    return <span className={`hw-pdp-sprite sheet-${product.sheet} q${product.quadrant}`} style={getProductImageStyle(product, i)} aria-hidden="true"/>;
  };

  return <main className={`hw-page hw-pdp-page ${holidayFontClass}`}>
    <Header />
    <div className="hw-wrap">
      <nav className="hw-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/holiday">Holiday Shop</Link><span>/</span><Link href={crumbHref}>{crumbLabel}</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
      <div className="hw-pdp">
        <section className="hw-gallery" aria-label={`${product.name} gallery`}>
          {gallery.length > 1 && <div className="hw-thumbs">{gallery.map((_, i) => <button type="button" key={i} className={isBag ? "contain" : ""} aria-label={`Photo ${i + 1}`} aria-current={i === idx} onClick={() => go(i)}>{media(i, "76px")}</button>)}</div>}
          <div className={`hw-main${isBag ? " contain" : ""}${zoom ? " zoom" : ""}`}
            onClick={(e) => { if (window.matchMedia("(hover: none)").matches) return; const r = e.currentTarget.getBoundingClientRect(); setZoom(zoom ? null : { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
            onMouseMove={(e) => { if (!zoom) return; const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
            onMouseLeave={() => setZoom(null)}
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => { if (touchX.current === null) return; const dx = e.changedTouches[0].clientX - touchX.current; touchX.current = null; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); }}
            style={zoom ? ({ "--zx": `${zoom.x}%`, "--zy": `${zoom.y}%` } as React.CSSProperties) : undefined}>
            {product.badge && <span className="hw-badge">{product.badge}</span>}
            <Heart slug={product.slug} name={product.name} category={product.category} className="hw-heart hw-heart-float"/>
            {media(idx, "(max-width: 960px) 100vw, 56vw", true)}
            {gallery.length > 1 && <>
              <button type="button" className="hw-nav-btn l" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); go(idx - 1); }}><svg viewBox="0 0 16 16"><path d="M10 3 5 8l5 5"/></svg></button>
              <button type="button" className="hw-nav-btn r" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); go(idx + 1); }}><svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5"/></svg></button>
              <span className="hw-dots" aria-hidden="true">{gallery.map((_, i) => <i key={i} className={i === idx ? "on" : ""}/>)}</span>
            </>}
          </div>
        </section>

        <section className="hw-info">
          <div>
            <p className="hw-eyebrow hw-berry">The Holiday Edit</p>
            <h1>{product.name}</h1>
          </div>
          <div className="hw-price-row">
            {price > 0 && <span className="hw-price">{formatMoney(price)}</span>}
            {product.compareAt && <del>{formatMoney(product.compareAt)}</del>}
            <small>{market === "US" ? `Free US delivery over $${US_FREE_SHIPPING_THRESHOLD_USD}` : `Tracked delivery to ${country}`}</small>
          </div>
          <div className="hw-flag">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12"/><path d="M3 13h18M12 9v12M12 9c-1.5-4-6-4.5-6-1.5S12 9 12 9zm0 0c1.5-4 6-4.5 6-1.5S12 9 12 9z"/></svg>
            <span>{reward.next
              ? <>Spend &amp; Save: add <b>{formatMoney(reward.amountToNextUsd)}</b> more to your bag to save <b>{reward.next.percent}%</b> at checkout.</>
              : <>This piece already unlocks <b>{reward.percent}% off</b> with Spend &amp; Save at checkout.</>}</span>
          </div>

          {colors.length > 0 && <div className="hw-opt">
            <h2>Color <span>{color.name}</span></h2>
            <div className="hw-colors">{colors.map((item) => <button type="button" key={item.name} style={{ background: item.value }} aria-label={item.name} aria-pressed={color.name === item.name} onClick={() => setColor(item)}/>)}</div>
          </div>}

          {isShoe && heelOptions.length > 1 && <div className="hw-opt">
            <h2>Heel height <span>{heelHeightCm} cm</span></h2>
            <div className="hw-sizes">{heelOptions.map((height) => <button type="button" key={height} aria-pressed={heelHeightCm === height} onClick={() => selectHeel(height)}>{height} cm</button>)}</div>
          </div>}

          <div className="hw-opt" ref={buyRef}>
            <h2>{isShoe ? "AMB size" : "Size"} {isShoe ? <Link href="/size-guide#shoes">Shoe size guide</Link> : <span className="hw-size-links"><button type="button" onClick={() => { setFitModalTab("profile"); setFitModalOpen(true); }}>Find my size</button><Link href="/size-guide">Size guide</Link></span>}</h2>
            <div className="hw-sizes" role="group" aria-label="Choose a size">{sizes.map((s) => {
              const out = soldOut(s);
              return <button type="button" key={s} disabled={out} aria-pressed={size === s} onClick={() => { setSize(s); setSizeMsg(""); }} className={recommended === s ? "rec" : ""} title={out ? "Sold Out" : recommended === s ? "Recommended for your fit" : undefined}>{s}{recommended === s && <em aria-label="Recommended for your fit">★</em>}</button>;
            })}</div>
            <p className="hw-size-msg" aria-live="polite">{sizeMsg || (size && !unavailable && !preparationNotice && typeof stockOf(size) === "number" && (stockOf(size) as number) <= 5 ? `Only ${stockOf(size)} left in ${size}` : fitRec?.supported && recommended ? `Your fit match: ${recommended}` : "")}</p>
            {!isShoe && <SizeFinder product={product} sizes={sizes} onSelect={(s) => { setSize(s); setSizeMsg(""); }} externalOpen={fitModalOpen} onExternalClose={() => setFitModalOpen(false)} activeTab={fitModalTab} onTabChange={setFitModalTab} hideTrigger/>}
          </div>

          <div className="hw-buy">
            <button className="hw-btn hw-btn-ink" type="button" onClick={add} disabled={unavailable}>{deliveryRestricted ? "U.S. delivery only" : allSoldOut ? "Sold Out" : "Add to bag"}</button>
            <Heart slug={product.slug} name={product.name} category={product.category} className="hw-heart"/>
          </div>

          <div className="hw-perks">
            <div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7h12v9H2zM14 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg><span suppressHydrationWarning>{preparationNotice ? preparationNotice : `Order today: estimated arrival ${delivery.rangeLabel}`}</span></div>
            <div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/></svg><span>Easy returns within 30 days · <Link href="/returns">Return policy</Link></span></div>
            <div><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="11" width="12" height="9" rx="1"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg><span>Secure checkout · Visa, Mastercard, Amex, Apple Pay</span></div>
            <div><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg><span>Gifting? <Link href="/gift-cards">Send an e-gift card</Link> by email in minutes</span></div>
          </div>

          {ctl && <div className="hw-ctl">
            <Link href={`/products/${ctl.slug}`} className={`hw-ctl-im${ctl.category === "Bags" ? " contain" : ""}`}>{getDirectProductImage(ctl, 0) ? <Image src={getDirectProductImage(ctl, 0)!} alt={ctl.name} fill sizes="90px"/> : <span className={`hw-pdp-sprite sheet-${ctl.sheet} q${ctl.quadrant}`} style={getProductImageStyle(ctl, 0)}/>}</Link>
            <p><span className="hw-eyebrow hw-berry">Complete the look</span><strong>{ctl.name}</strong>{formatMoney(productPrice(ctl))}</p>
            <Link className="hw-btn hw-btn-outline" href={`/products/${ctl.slug}`}>View</Link>
          </div>}

          <div className="hw-acc">
            <details open><summary>Details</summary><p>{product.description || "An effortless AMB essential with a softly structured silhouette and an easy, feminine finish."}</p></details>
            <details><summary>Fabric &amp; care</summary><p>{product.materials || "Designed for repeat wear with thoughtful seaming and an easy feel."}</p><p>{product.care || "Follow the care label attached to the item to preserve color, shape and finish."}</p></details>
            <details><summary>Size &amp; fit</summary>{isShoe ? <ShoeSizeGuide compact/> : <p>Use the available sizes and garment measurements shown for this product. Our size guide includes US, CA, UK, AU and NZ conversions. <button type="button" className="hw-inline-link" onClick={() => { setFitModalTab("profile"); setFitModalOpen(true); }}>Find my size</button></p>}</details>
            <details><summary>Delivery &amp; returns</summary><p suppressHydrationWarning>{delivery.isSupplierLinked ? `Estimated delivery for this piece to ${country}: ${delivery.windowLabel}${delivery.prepMinDays > 0 ? ` (includes ${delivery.prepMinDays}-day order preparation)` : ""}. ` : delivery.prepMinDays > 0 ? `Orders are prepared within ${delivery.prepMinDays} business days before dispatch. ` : ""}US delivery is free on orders over ${US_FREE_SHIPPING_THRESHOLD_USD}, otherwise from $9.95. Standard transit: US and Canada 12–18 business days · UK 10–21 · Australia and New Zealand 12–21. Estimates, not guarantees. Returns within 30 days. <Link href="/shipping">Shipping</Link> · <Link href="/returns">Returns</Link></p></details>
          </div>
          <p className="hw-fine">Questions about fit or delivery? DM <a href="https://www.instagram.com/ambb.outique/" target="_blank" rel="noopener noreferrer">@ambb.outique</a> or <Link href="/contact">contact us</Link>.</p>
        </section>
      </div>
    </div>

    <ProductReviews product={product}/>

    {alsoLike.length > 0 && <section className="hw-section hw-also">
      <div className="hw-wrap">
        <div className="hw-head"><div><p className="hw-eyebrow hw-berry">For the same night</p><h2>You may also like</h2></div><Link className="hw-u-link" href="/holiday">Shop the holiday edit</Link></div>
        <div className="hw-grid">{alsoLike.map((item) => <ProductCard key={item.slug} product={item} compact/>)}</div>
      </div>
    </section>}

    <div className={`hw-sticky-buy${stickyOn ? " show" : ""}`} aria-hidden={!stickyOn}>
      <span>{product.name}{price > 0 && ` · ${formatMoney(price)}`}</span>
      <button className="hw-btn hw-btn-ink" type="button" onClick={add} disabled={unavailable} tabIndex={stickyOn ? 0 : -1}>{deliveryRestricted ? "U.S. delivery only" : allSoldOut ? "Sold Out" : size ? "Add to bag" : "Choose size"}</button>
    </div>
    {answers}
    <Footer />
  </main>;
}
