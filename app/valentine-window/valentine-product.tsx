"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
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
import {
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  getDiscountState,
  markets,
  US_FREE_SHIPPING_THRESHOLD_USD,
} from "../commerce";
import { useSavedItems } from "../saved-items";
import { holidayFontClass } from "../holiday-window/fonts";
import { productImageAlt } from "../product-image-alt";
import { useValentineHomeHref } from "./valentine-context";
import "./valentine-home.css";
import "./valentine-product.css";

const defaultSizes = ["2", "4", "6", "8", "10", "12"];
const fallbackColorNames = ["Crimson", "Blush", "Black"];

function crumbFor(product: Product): [string, string] {
  const c = product.category;
  const map: Record<string, [string, string]> = {
    Dresses: ["Dresses", "/collections/dresses"],
    Bags: ["Handbags", "/collections/bags"],
    Shoes: ["Shoes & Heels", "/collections/shoes"],
    Tops: ["Tops & Coats", "/collections/tops-blouses"],
    Sets: ["Matching Sets", "/collections/sets"],
    Skirts: ["Skirts", "/collections/skirts"],
    Pants: ["Pants & Trousers", "/collections/pants"],
    Shorts: ["Shorts", "/collections/shorts"],
    Knitwear: ["Knitwear", "/collections/knitwear"],
    Playsuits: ["Jumpsuits & Playsuits", "/collections/rompers-playsuits"],
    Accessories: ["Jewelry & Accessories", "/valentine/gifts-under-50"],
  };
  return map[c] || [c, "/collections"];
}

function ValentineHeart({
  slug,
  name,
  category,
  className,
}: {
  slug: string;
  name: string;
  category: string;
  className: string;
}) {
  const { saved, toggle } = useSavedItems();
  const { trackEvent } = useStore();
  const isSaved = saved.includes(slug);
  return (
    <button
      type="button"
      className={`${className}${isSaved ? " saved" : ""}`}
      aria-pressed={isSaved}
      aria-label={isSaved ? `Remove ${name} from saved pieces` : `Save ${name} to wishlist`}
      onClick={() => {
        if (toggle(slug)) trackEvent("save_item", { slug, category, source: "valentine-product" });
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" />
      </svg>
    </button>
  );
}

export default function ValentineProductDetail({
  product,
  initialSize,
  initialHeelHeightCm,
  initialDeliveryWindows,
  answers,
}: {
  product: Product;
  initialSize?: string;
  initialHeelHeightCm?: number;
  initialDeliveryWindows?: ProductDeliveryWindows;
  answers?: ReactNode;
}) {
  const homeHref = useValentineHomeHref();
  const isShoe = product.category === "Shoes";
  const isContainedCategory = product.category === "Bags" || product.category === "Accessories";

  const colors = product.colors.map((value, index) => ({
    name: product.colorNames?.[index] || fallbackColorNames[index] || `Color ${index + 1}`,
    value,
  }));
  const heelOptions =
    product.shoeVariants?.map((variant) => variant.heelHeightCm) ||
    (product.heelHeightCm ? [product.heelHeightCm] : []);
  const initialHeel =
    initialHeelHeightCm !== undefined && heelOptions.includes(initialHeelHeightCm)
      ? initialHeelHeightCm
      : heelOptions[0];
  const [heelHeightCm, setHeelHeightCm] = useState<number | undefined>(initialHeel);
  const activeShoeVariant = product.shoeVariants?.find((variant) => variant.heelHeightCm === heelHeightCm);
  const sizes = activeShoeVariant?.sizes?.length
    ? activeShoeVariant.sizes
    : product.sizes?.length
      ? product.sizes
      : defaultSizes;
  const stockOf = (s: string) =>
    stockForSize({ slug: product.slug, stock: activeShoeVariant?.stock ?? product.stock }, s);
  const soldOut = (s: string) => {
    const n = stockOf(s);
    return n !== undefined && n <= 0;
  };
  const firstAvailable = sizes.find((s) => !soldOut(s));
  const [size, setSize] = useState<string | null>(() => {
    if (initialSize && sizes.includes(initialSize) && !soldOut(initialSize)) return initialSize;
    return sizes.length === 1 && firstAvailable ? firstAvailable : null;
  });
  const [color, setColor] = useState(colors[0] || { name: "One color", value: "#8c1528" });
  const [sizeMsg, setSizeMsg] = useState("");
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [fitModalTab, setFitModalTab] = useState<SizeFinderTab>("profile");
  const [fitModalOpen, setFitModalOpen] = useState(false);
  const [stickyOn, setStickyOn] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const buyRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  const {
    addItem,
    openCart,
    cartTotal,
    formatMoney,
    preferredCategories,
    recordProductView,
    market,
    promoCode,
    catalog,
    getProductDeliveryWindow,
    isProductUsWarehouse,
  } = useStore();
  const { profile: fitProfile } = useFitProfile();

  const preparationNotice = getPreparationNotice(product);
  const pricingSize = size || sizes[Math.min(1, sizes.length - 1)];
  const price = productPrice(product, pricingSize);
  const deliveryRestricted = product.shipsToUsOnly && market !== "US";
  const allSoldOut = !firstAvailable;
  const unavailable = deliveryRestricted || allSoldOut;
  const shipsFromUs = market === "US" && isProductUsWarehouse(product.slug);

  const supplierWindow = getProductDeliveryWindow(product.slug) ?? initialDeliveryWindows?.[market];
  const delivery = useMemo(
    () =>
      estimateDeliveryWindow(market, {
        nowMs,
        preparationNotice,
        supplierWindow,
        eventDateIso: "2027-02-14",
      }),
    [market, nowMs, preparationNotice, supplierWindow],
  );

  const fitRec = useMemo(
    () => (!isShoe && fitProfile ? recommendSizeForProduct({ ...product, sizes }, fitProfile) : null),
    [isShoe, fitProfile, product, sizes],
  );
  const recommended = fitRec?.supported && !fitRec.isOneSize ? fitRec.recommendedSize : undefined;

  // Bag-aware Spend & Save calculation: shows what tier adding this piece unlocks!
  const projectedSubtotal = cartTotal + price;
  const projectedReward = getDiscountState(projectedSubtotal, nowMs, promoCode);
  const country = markets[market]?.country || "the United States";
  const [crumbLabel, crumbHref] = crumbFor(product);

  const completeLook = useMemo(
    () => createCompleteLook(product, catalog, preferredCategories),
    [product, catalog, preferredCategories],
  );
  const alsoLike = useMemo(() => {
    const picked = [...completeLook];
    if (picked.length < 4) {
      const more = rankRecommendations(
        catalog,
        [product.slug, ...picked.map((p) => p.slug)],
        [product.category, ...preferredCategories],
        [product],
      );
      for (const item of more) {
        if (picked.length >= 4) break;
        if (!picked.some((p) => p.slug === item.slug)) picked.push(item);
      }
    }
    return picked.slice(0, 4);
  }, [completeLook, catalog, product, preferredCategories]);
  const ctl = completeLook[0];
  const ctlOneSize =
    ctl && (ctl.category === "Bags" || ctl.category === "Accessories" || (ctl.sizes?.length ?? 0) <= 1);
  const combinedWithCtl = ctl ? getDiscountState(projectedSubtotal + productPrice(ctl), nowMs, promoCode) : null;

  const spriteCount = product.gallerySprite ? product.gallerySprite.columns * product.gallerySprite.rows : 0;
  const gallery: Array<string | undefined> =
    product.gallerySprite && product.images?.length === 1
      ? Array.from({ length: spriteCount }, () => product.images![0])
      : product.gallerySprite && product.images?.[1]
        ? Array.from({ length: 1 + spriteCount }, (_, index) =>
            index === 0 ? product.images![0] : product.images![1],
          )
        : product.images?.length
          ? product.images
          : [undefined];

  const go = (i: number) => {
    setZoom(null);
    setIdx((i + gallery.length) % gallery.length);
  };

  useEffect(() => {
    recordProductView(product);
  }, [product, recordProductView]);

  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setStickyOn(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const add = () => {
    if (unavailable) return;
    if (!size) {
      setSizeMsg("Please select your size above.");
      buyRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSizeMsg("");
    addItem(product, {
      size,
      color: color.name,
      quantity: 1,
      heelHeightCm: isShoe ? (heelHeightCm ?? product.heelHeightCm) : undefined,
    });
    openCart();
  };

  const selectHeel = (height: number) => {
    const next = product.shoeVariants?.find((variant) => variant.heelHeightCm === height);
    const nextSizes = next?.sizes?.length ? next.sizes : product.sizes?.length ? product.sizes : defaultSizes;
    setHeelHeightCm(height);
    if (size && !nextSizes.includes(size)) setSize(null);
  };

  const media = (i: number, sizesAttr: string, priority = false) => {
    const direct = gallery[i] ? getDirectProductImage(product, i) : undefined;
    if (direct) {
      return (
        <Image
          src={direct}
          alt={productImageAlt(product, direct, i)}
          fill
          sizes={sizesAttr}
          priority={priority}
          unoptimized={direct.startsWith("/editorial/")}
        />
      );
    }
    return (
      <span
        className={`vw-pdp-sprite sheet-${product.sheet} q${product.quadrant}`}
        style={getProductImageStyle(product, i)}
        aria-hidden="true"
      />
    );
  };

  return (
    <main className={`vw-page vw-pdp-page ${holidayFontClass}`}>
      <Header />
      <div className="vw-wrap">
        <nav className="vw-crumbs" aria-label="Breadcrumb">
          <Link href={homeHref}>Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/valentine">Valentine Shop</Link>
          <span aria-hidden="true">/</span>
          <Link href={crumbHref}>{crumbLabel}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="vw-pdp">
          <section className="vw-gallery" aria-label={`${product.name} gallery`}>
            {gallery.length > 1 && (
              <div className="vw-thumbs">
                {gallery.map((_, i) => (
                  <button
                    type="button"
                    key={i}
                    className={isContainedCategory ? "contain" : ""}
                    aria-label={`Photo ${i + 1}`}
                    aria-current={i === idx}
                    onClick={() => go(i)}
                  >
                    {media(i, "78px")}
                  </button>
                ))}
              </div>
            )}
            <div
              className={`vw-main${isContainedCategory ? " contain" : ""}${zoom ? " zoom" : ""}`}
              onClick={(e) => {
                if (window.matchMedia("(hover: none)").matches) return;
                const r = e.currentTarget.getBoundingClientRect();
                setZoom(
                  zoom
                    ? null
                    : {
                        x: ((e.clientX - r.left) / r.width) * 100,
                        y: ((e.clientY - r.top) / r.height) * 100,
                      },
                );
              }}
              onMouseMove={(e) => {
                if (!zoom) return;
                const r = e.currentTarget.getBoundingClientRect();
                setZoom({
                  x: ((e.clientX - r.left) / r.width) * 100,
                  y: ((e.clientY - r.top) / r.height) * 100,
                });
              }}
              onMouseLeave={() => setZoom(null)}
              onTouchStart={(e) => {
                touchX.current = e.touches[0].clientX;
              }}
              onTouchEnd={(e) => {
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                touchX.current = null;
                if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
              }}
              style={zoom ? ({ "--zx": `${zoom.x}%`, "--zy": `${zoom.y}%` } as CSSProperties) : undefined}
            >
              {(allSoldOut || product.badge) && (
                <span className="vw-pdp-badge">{allSoldOut ? "Sold Out" : product.badge}</span>
              )}
              <ValentineHeart
                slug={product.slug}
                name={product.name}
                category={product.category}
                className="vw-heart vw-heart-float"
              />
              {media(idx, "(max-width: 960px) 100vw, 56vw", true)}
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    className="vw-nav-btn l"
                    aria-label="Previous photo"
                    onClick={(e) => {
                      e.stopPropagation();
                      go(idx - 1);
                    }}
                  >
                    <svg viewBox="0 0 16 16">
                      <path d="M10 3 5 8l5 5" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="vw-nav-btn r"
                    aria-label="Next photo"
                    onClick={(e) => {
                      e.stopPropagation();
                      go(idx + 1);
                    }}
                  >
                    <svg viewBox="0 0 16 16">
                      <path d="m6 3 5 5-5 5" />
                    </svg>
                  </button>
                  <span className="vw-dots" aria-hidden="true">
                    {gallery.map((_, i) => (
                      <i key={i} className={i === idx ? "on" : ""} />
                    ))}
                  </span>
                </>
              )}
            </div>
          </section>

          <section className="vw-info">
            <div className="vw-info-top">
              <div className="vw-info-eyebrow-row">
                <p className="vw-eyebrow vw-berry" style={{ marginBottom: 0 }}>
                  February 14 · The Valentine&apos;s Day Edit
                </p>
                {shipsFromUs && <span className="vw-us-pill">Ships from U.S.</span>}
              </div>
              <h1>{product.name}</h1>
            </div>

            <div className="vw-price-row">
              {price > 0 && (
                <span className="vw-price" suppressHydrationWarning>
                  {formatMoney(price)}
                </span>
              )}
              {product.compareAt && <del suppressHydrationWarning>{formatMoney(product.compareAt)}</del>}
              <small>
                {market === "US"
                  ? `Complimentary U.S. shipping over $${US_FREE_SHIPPING_THRESHOLD_USD}`
                  : `Tracked delivery to ${country}`}
              </small>
            </div>

            <div className="vw-pdp-flag">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" />
              </svg>
              <div>
                {projectedReward.percent > 0 ? (
                  <span>
                    {cartTotal > 0 ? "With your current bag, this" : "This"} piece unlocks{" "}
                    <b>{projectedReward.percent}% off automatically</b> with Spend &amp; Save
                    {projectedReward.next ? (
                      <>
                        {" "}
                        (add <b suppressHydrationWarning>{formatMoney(projectedReward.amountToNextUsd)}</b> more for{" "}
                        <b>{projectedReward.next.percent}% off</b>).
                      </>
                    ) : (
                      " (maximum 25% tier!)."
                    )}
                  </span>
                ) : (
                  <span>
                    Spend &amp; Save: add{" "}
                    <b suppressHydrationWarning>{formatMoney(projectedReward.amountToNextUsd)}</b> more to unlock{" "}
                    <b>{projectedReward.next?.percent ?? 5}% off</b> automatically — up to <b>25% off</b> $500.
                  </span>
                )}
                <small>
                  First AMB order? Enter code <b>{FIRST_ORDER_CODE}</b> for {FIRST_ORDER_DISCOUNT_PERCENT}% off (best
                  eligible offer applies).
                </small>
              </div>
            </div>

            <div className="vw-pdp-feb14" suppressHydrationWarning>
              <div>
                <strong>
                  {preparationNotice
                    ? preparationNotice
                    : `Estimated delivery to ${country}: ${delivery.rangeLabel}`}
                </strong>
                <span>
                  {delivery.eventStatus === "on-time"
                    ? `♥ ${delivery.eventLabel || "Arrives before Valentine's Day (Feb 14)"}`
                    : delivery.eventStatus === "tight"
                      ? delivery.eventLabel
                      : "Need an instant February 14 gift? Digital e-gift cards arrive by email in minutes."}
                </span>
              </div>
              {delivery.eventStatus === "too-soon" && <Link href="/gift-cards">Send E-Gift Card →</Link>}
            </div>

            {colors.length > 0 && (
              <div className="vw-opt">
                <h2>
                  Color <span>{color.name}</span>
                </h2>
                <div className="vw-colors">
                  {colors.map((item) => (
                    <button
                      type="button"
                      key={item.name}
                      style={{ background: item.value }}
                      aria-label={item.name}
                      aria-pressed={color.name === item.name}
                      onClick={() => setColor(item)}
                    />
                  ))}
                </div>
              </div>
            )}

            {isShoe && heelOptions.length > 1 && (
              <div className="vw-opt">
                <h2>
                  Heel height <span>{heelHeightCm} cm</span>
                </h2>
                <div className="vw-sizes">
                  {heelOptions.map((height) => (
                    <button
                      type="button"
                      key={height}
                      aria-pressed={heelHeightCm === height}
                      onClick={() => selectHeel(height)}
                    >
                      {height} cm
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="vw-opt" ref={buyRef}>
              <h2>
                {isShoe ? "AMB EU size" : "Size"}{" "}
                {isShoe ? (
                  <Link href="/size-guide#shoes">Shoe size guide</Link>
                ) : (
                  <span className="vw-size-links">
                    <button
                      type="button"
                      onClick={() => {
                        setFitModalTab("profile");
                        setFitModalOpen(true);
                      }}
                    >
                      Find my size (20s)
                    </button>
                    <Link href="/size-guide">Size guide</Link>
                  </span>
                )}
              </h2>
              <div className="vw-sizes" role="group" aria-label="Choose a size">
                {sizes.map((s) => {
                  const out = soldOut(s);
                  return (
                    <button
                      type="button"
                      key={s}
                      disabled={out}
                      aria-pressed={size === s}
                      onClick={() => {
                        setSize(s);
                        setSizeMsg("");
                      }}
                      className={recommended === s ? "rec" : ""}
                      title={out ? "Sold Out" : recommended === s ? "Recommended for your fit" : undefined}
                    >
                      {s}
                      {recommended === s && <em aria-label="Recommended for your fit">★</em>}
                    </button>
                  );
                })}
              </div>
              <p className="vw-size-msg" aria-live="polite">
                {sizeMsg ||
                  (size &&
                  !unavailable &&
                  !preparationNotice &&
                  typeof stockOf(size) === "number" &&
                  (stockOf(size) as number) <= 5
                    ? `Only ${stockOf(size)} left in ${size}`
                    : fitRec?.supported && recommended
                      ? `Fit Studio match: ${recommended}`
                      : "")}
              </p>
              {!isShoe && (
                <SizeFinder
                  product={product}
                  sizes={sizes}
                  onSelect={(s) => {
                    setSize(s);
                    setSizeMsg("");
                  }}
                  externalOpen={fitModalOpen}
                  onExternalClose={() => setFitModalOpen(false)}
                  activeTab={fitModalTab}
                  onTabChange={setFitModalTab}
                  hideTrigger
                />
              )}
            </div>

            <div className="vw-buy">
              <button className="vw-btn vw-btn-buy vw-pdp-add-btn" type="button" onClick={add} disabled={unavailable}>
                {deliveryRestricted ? "U.S. delivery only" : allSoldOut ? "Sold Out" : "Add to Bag"}
              </button>
              <ValentineHeart
                slug={product.slug}
                name={product.name}
                category={product.category}
                className="vw-heart"
              />
            </div>
            <p className="vw-gift-hint">
              Gifting &amp; unsure of her size?{" "}
              <Link href="/gift-cards">Send an instant AMB Valentine E-Gift Card</Link> ($25–$500).
            </p>

            <div className="vw-perks">
              <div>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2 7h12v9H2zM14 10h4l3 3v3h-7z" />
                  <circle cx="6" cy="18" r="2" />
                  <circle cx="17" cy="18" r="2" />
                </svg>
                <span>
                  {market === "US"
                    ? `Free tracked U.S. shipping over $${US_FREE_SHIPPING_THRESHOLD_USD} · Also ships to CA, UK, AU & NZ`
                    : `Tracked international shipping to ${country} in ${markets[market].currency}`}
                </span>
              </div>
              <div>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
                </svg>
                <span>
                  Easy 30-day returns on eligible unworn pieces · <Link href="/returns">Return policy</Link>
                </span>
              </div>
              <div>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="6" y="11" width="12" height="9" rx="1" />
                  <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
                </svg>
                <span>Encrypted Stripe checkout · Visa, Mastercard, Amex, Apple Pay &amp; AMB Gift Cards</span>
              </div>
            </div>

            {ctl && (
              <div className="vw-ctl">
                <Link
                  href={`/products/${ctl.slug}`}
                  className={`vw-ctl-im${ctl.category === "Bags" || ctl.category === "Accessories" ? " contain" : ""}`}
                >
                  {getDirectProductImage(ctl, 0) ? (
                    <Image src={getDirectProductImage(ctl, 0)!} alt={ctl.name} fill sizes="92px" />
                  ) : (
                    <span
                      className={`vw-pdp-sprite sheet-${ctl.sheet} q${ctl.quadrant}`}
                      style={getProductImageStyle(ctl, 0)}
                    />
                  )}
                </Link>
                <div className="vw-ctl-meta">
                  <span className="vw-eyebrow vw-berry">Complete her February 14 look</span>
                  <strong>
                    <Link href={`/products/${ctl.slug}`}>{ctl.name}</Link>
                  </strong>
                  <span suppressHydrationWarning>{formatMoney(productPrice(ctl))}</span>
                  {combinedWithCtl && combinedWithCtl.percent > projectedReward.percent && (
                    <small>Pairing both unlocks {combinedWithCtl.percent}% Spend &amp; Save!</small>
                  )}
                </div>
                <div className="vw-ctl-actions">
                  {ctlOneSize && (
                    <button
                      type="button"
                      className="vw-btn vw-btn-ink"
                      onClick={() => {
                        addItem(ctl, {
                          size: ctl.sizes?.[0] || "One Size",
                          color: ctl.colorNames?.[0] || "Selected",
                          quantity: 1,
                        });
                        openCart();
                      }}
                    >
                      + Pair
                    </button>
                  )}
                  <Link className="vw-btn vw-btn-outline-dark" href={`/products/${ctl.slug}`}>
                    View
                  </Link>
                </div>
              </div>
            )}

            <div className="vw-acc">
              <details open>
                <summary>Details &amp; styling notes</summary>
                <p>
                  {product.description ||
                    "Curated by AMB BOUTIQUE with a softly structured silhouette and polished feminine finish made for dinner reservations and evening plans."}
                </p>
              </details>
              <details>
                <summary>Fabric &amp; care</summary>
                <p>{product.materials || "Thoughtful construction selected for drape, comfort and repeat wear."}</p>
                <p>
                  {product.care ||
                    "Follow the care label attached to the garment to preserve color, texture and silhouette."}
                </p>
              </details>
              <details>
                <summary>Size &amp; fit guidance</summary>
                {isShoe ? (
                  <ShoeSizeGuide compact />
                ) : (
                  <p>
                    True to AMB U.S. sizing; compare bust, waist and hip measurements in our{" "}
                    <Link href="/size-guide">international size guide</Link> (US, CA, UK, AU &amp; NZ) or{" "}
                    <button
                      type="button"
                      className="vw-inline-link"
                      onClick={() => {
                        setFitModalTab("profile");
                        setFitModalOpen(true);
                      }}
                    >
                      open Fit Studio
                    </button>
                    .
                  </p>
                )}
              </details>
              <details>
                <summary>Valentine delivery &amp; 30-day returns</summary>
                <p suppressHydrationWarning>
                  {delivery.isSupplierLinked
                    ? `Estimated delivery for this piece to ${country}: ${delivery.windowLabel}${delivery.prepMinDays > 0 ? ` (includes ${delivery.prepMinDays}-day preparation)` : ""}. `
                    : delivery.prepMinDays > 0
                      ? `Prepared within ${delivery.prepMinDays} business days before tracked dispatch. `
                      : ""}
                  Complimentary U.S. shipping on orders over ${US_FREE_SHIPPING_THRESHOLD_USD} (otherwise from $9.95).
                  Standard tracked transit: US &amp; Canada 12–18 business days · UK 10–21 · Australia &amp; New Zealand
                  12–21. Easy return requests within 30 days of delivery. <Link href="/shipping">Shipping</Link> ·{" "}
                  <Link href="/returns">Returns</Link>
                </p>
              </details>
            </div>

            <p className="vw-fine">
              Need personal styling or sizing help? Write to{" "}
              <a href="mailto:info@ambboutique.online">info@ambboutique.online</a> or DM{" "}
              <a href="https://www.instagram.com/ambb.outique/" target="_blank" rel="noopener noreferrer">
                @ambb.outique
              </a>
              .
            </p>
          </section>
        </div>
      </div>

      <ProductReviews product={product} />

      {alsoLike.length > 0 && (
        <section className="vw-section vw-also">
          <div className="vw-wrap">
            <div className="vw-head">
              <div>
                <p className="vw-eyebrow vw-berry">Styled for February 14</p>
                <h2>You may also love</h2>
              </div>
              <Link className="vw-u-link" href="/valentine">
                Shop the Valentine edit
              </Link>
            </div>
            <div className="vw-grid">
              {alsoLike.map((item) => (
                <ProductCard key={item.slug} product={item} compact />
              ))}
            </div>
          </div>
        </section>
      )}

      <div className={`vw-sticky-buy${stickyOn ? " show" : ""}`} aria-hidden={!stickyOn}>
        <span suppressHydrationWarning>
          {product.name}
          {price > 0 && ` · ${formatMoney(price)}`}
        </span>
        <button
          className="vw-btn"
          type="button"
          onClick={add}
          disabled={unavailable}
          tabIndex={stickyOn ? 0 : -1}
        >
          {deliveryRestricted ? "U.S. only" : allSoldOut ? "Sold Out" : size ? "Add to Bag" : "Choose Size"}
        </button>
      </div>

      {answers}
      <Footer />
    </main>
  );
}
