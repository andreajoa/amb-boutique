"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Footer, Header, ProductCard, getDirectProductImage, getProductImageStyle } from "../../components";
import type { Product } from "../../data";
import { productPrice } from "../../product-pricing";
import { stockForSize } from "../../product-inventory";
import { getPreparationNotice } from "../../product-fulfillment";
import type { ProductDeliveryWindows } from "../../product-delivery-shared";
import { useStore } from "../../store-provider";
import { SizeFinder, type SizeFinderTab } from "../../size-finder";
import { ShoeSizeGuide } from "../../shoe-size-guide";
import { estimateDeliveryWindow, recommendSizeForProduct } from "../../fit-engine";
import { useFitProfile } from "../../fit-profile";
import { createCompleteLook } from "../../recommendations";
import { StyleMatches } from "../../style-matches";
import { ProductReviews } from "../../product-reviews";
import { PaymentMarks } from "../../payment-marks";
import { markets } from "../../commerce";
import { SaveButton } from "../../saved-items";
import { productImageAlt } from "../../product-image-alt";

const defaultSizes = ["2", "4", "6", "8", "10", "12"];
const defaultColors = [
  { name: "Ivory", value: "#efe8dc" },
  { name: "Black", value: "#171717" },
  { name: "Camel", value: "#a46d4e" },
];

export default function ProductDetail({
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
  /** Perguntas e guias da peça, renderizados no servidor (SEO/GEO), antes do rodapé. */
  answers?: React.ReactNode;
}) {
  const isShoe = product.category === "Shoes";
  const colors = product.colors.map((value, index) => ({ name: product.colorNames?.[index] || defaultColors[index]?.name || `Color ${index + 1}`, value }));
  const heelOptions = product.shoeVariants?.map((variant) => variant.heelHeightCm) || (product.heelHeightCm ? [product.heelHeightCm] : []);
  const initialHeel = initialHeelHeightCm !== undefined && heelOptions.includes(initialHeelHeightCm) ? initialHeelHeightCm : heelOptions[0];
  const initialShoeVariant = product.shoeVariants?.find((variant) => variant.heelHeightCm === initialHeel);
  const initialSizes = initialShoeVariant?.sizes?.length ? initialShoeVariant.sizes : product.sizes?.length ? product.sizes : defaultSizes;
  const startingSize = initialSize && initialSizes.includes(initialSize) ? initialSize : initialSizes[Math.min(1, initialSizes.length - 1)] || "One Size";

  const [heelHeightCm, setHeelHeightCm] = useState<number | undefined>(initialHeel);
  const activeShoeVariant = product.shoeVariants?.find((variant) => variant.heelHeightCm === heelHeightCm);
  const sizes = activeShoeVariant?.sizes?.length ? activeShoeVariant.sizes : product.sizes?.length ? product.sizes : defaultSizes;
  const preparationNotice = getPreparationNotice(product);

  const [size, setSize] = useState(startingSize);
  const activeStock = stockForSize({ slug: product.slug, stock: activeShoeVariant?.stock ?? product.stock }, size);
  const selectedPrice = productPrice(product, size);
  const [color, setColor] = useState(colors[0] || defaultColors[0]);
  const [quantity, setQuantity] = useState(1);
  const quantityLimit = Math.min(10, activeStock ?? 10);
  const purchaseQuantity = Math.max(1, Math.min(quantity, quantityLimit));
  const [activeImage, setActiveImage] = useState<number | null>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement>(null);
  const lightboxReturnFocus = useRef<HTMLElement | null>(null);
  const { addItem, buyNow, formatMoney, preferredCategories, recordProductView, market, catalog: products, getProductDeliveryWindow } = useStore();
  const deliveryRestricted = product.shipsToUsOnly && market !== "US";
  const unavailable = deliveryRestricted || activeStock !== undefined && activeStock <= 0;
  const { profile: fitProfile } = useFitProfile();
  const [fitModalTab, setFitModalTab] = useState<SizeFinderTab>("profile");
  const [fitModalOpen, setFitModalOpen] = useState(false);
  const [eventDate, setEventDate] = useState("");
  const [showDateCheck, setShowDateCheck] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const supplierDeliveryWindow = getProductDeliveryWindow(product.slug) ?? initialDeliveryWindows?.[market];
  const shipsFromUs = market === "US" && Boolean(supplierDeliveryWindow?.usWarehouse);
  const deliveryEstimate = useMemo(
    () => estimateDeliveryWindow(market, {
      nowMs,
      preparationNotice,
      eventDateIso: eventDate || undefined,
      supplierWindow: supplierDeliveryWindow,
    }),
    [market, nowMs, preparationNotice, eventDate, supplierDeliveryWindow],
  );
  const fitRecommendation = useMemo(
    () => (!isShoe && fitProfile ? recommendSizeForProduct({ ...product, sizes }, fitProfile) : null),
    [isShoe, fitProfile, product, sizes],
  );
  const marketCountry = markets[market]?.country || "the United States";
  const deliveryLine = `Order today → estimated arrival ${deliveryEstimate.rangeLabel}`;
  const prepSummary = preparationNotice
    ? "Extended preparation applies · "
    : deliveryEstimate.prepMinDays <= 0
      ? "Estimate, not a guarantee · "
      : deliveryEstimate.isSupplierLinked
        ? `Includes ${deliveryEstimate.prepMinDays}-day order preparation · Estimate, not a guarantee · `
        : `Prepared within ${deliveryEstimate.prepMinDays} days · Estimate after dispatch, not a guarantee · `;
  const completeLook = useMemo(() => createCompleteLook(product, products, preferredCategories), [product, products, preferredCategories]);

  const spriteCount = product.gallerySprite ? product.gallerySprite.columns * product.gallerySprite.rows : 0;
  const gallery = product.gallerySprite && product.images?.length === 1
    ? Array.from({ length: spriteCount }, () => product.images![0])
    : product.gallerySprite && product.images?.[1]
      ? Array.from({ length: 1 + spriteCount }, (_, index) => index === 0 ? product.images![0] : product.images![1])
      : product.images?.length ? product.images : [undefined, undefined, undefined, undefined];

  useEffect(() => { recordProductView(product); }, [product, recordProductView]);

  const selectHeelHeight = (height: number) => {
    const nextVariant = product.shoeVariants?.find((variant) => variant.heelHeightCm === height);
    const nextSizes = nextVariant?.sizes?.length ? nextVariant.sizes : product.sizes?.length ? product.sizes : defaultSizes;
    setHeelHeightCm(height);
    if (!nextSizes.includes(size)) setSize(nextSizes[0] || "One Size");
  };

  const lightboxOpen = activeImage !== null;
  useEffect(() => {
    if (!lightboxOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lightboxCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveImage(null);
      if (event.key === "ArrowLeft") setActiveImage((current) => current === null ? null : (current - 1 + gallery.length) % gallery.length);
      if (event.key === "ArrowRight") setActiveImage((current) => current === null ? null : (current + 1) % gallery.length);
      if (event.key !== "Tab") return;
      const focusable = lightboxRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]),a[href]");
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      lightboxReturnFocus.current?.focus();
    };
  }, [gallery.length, lightboxOpen]);

  const addToBag = () => {
    if (unavailable) return;
    addItem(product, { size, color: color.name, quantity: purchaseQuantity, heelHeightCm: isShoe ? (heelHeightCm ?? product.heelHeightCm) : undefined });
  };

  return (
    <main>
      <Header />
      <div className="product-layout shell" data-reveal>
        <section className={`product-gallery${gallery.length === 5 ? " count-5" : ""}`} aria-label={`${product.name} gallery`}>
          {gallery.map((image, index) => {
            const directImage = image ? getDirectProductImage(product, index) : undefined;
            const isBagInterior = product.category === "Bags" && Boolean(
              directImage && (
                /\/inside[^/]*\.webp$/i.test(directImage) ||
                (/\/editorial\/bags\/products\/.+\/04\.webp$/i.test(directImage) && index === 3)
              ),
            );
            return <button type="button" key={`${image || "gallery"}-${index}`} className={`gallery-image gallery-q${Math.min(4, index + 1)}${directImage ? " has-direct-image" : ""}${isBagInterior ? " is-bag-interior" : ""}`} style={image && !directImage ? getProductImageStyle(product, index) : undefined} aria-label={isBagInterior ? `Open ${product.name} inside view (${index + 1} of ${gallery.length})` : `Open ${product.name} image ${index + 1} of ${gallery.length}`} onClick={(event) => { lightboxReturnFocus.current = event.currentTarget; setActiveImage(index); }} data-track={`product-gallery:${product.slug}:${index + 1}`}>{directImage && <Image src={directImage} alt={isBagInterior ? `${product.name}, inside view` : productImageAlt(product, directImage, index)} fill unoptimized={directImage.startsWith("/editorial/")} sizes={gallery.length === 5 && index === 4 ? "(max-width: 900px) 100vw, 66vw" : "(max-width: 560px) 88vw, (max-width: 900px) 100vw, 33vw"}/>}{isBagInterior && <em className="gallery-view-badge">Inside View</em>}<span aria-hidden="true">⌕</span></button>;
          })}
        </section>

        {activeImage !== null && <div className="product-lightbox" role="dialog" aria-modal="true" aria-label={`${product.name} image viewer`} ref={lightboxRef}>
          <button type="button" className="product-lightbox-backdrop" onClick={() => setActiveImage(null)} aria-label="Close image viewer"/>
          <div className="product-lightbox-panel">
            <button type="button" className="product-lightbox-close" onClick={() => setActiveImage(null)} aria-label="Close image viewer" ref={lightboxCloseRef}>×</button>
            <button type="button" className="product-lightbox-arrow previous" onClick={() => setActiveImage((activeImage - 1 + gallery.length) % gallery.length)} aria-label="Previous image">‹</button>
            <div className="product-lightbox-image" style={getDirectProductImage(product, activeImage) ? undefined : getProductImageStyle(product, activeImage)}>
              {getDirectProductImage(product, activeImage) && <Image src={getDirectProductImage(product, activeImage)!} alt={`${product.name}, enlarged view ${activeImage + 1}`} fill unoptimized={getDirectProductImage(product, activeImage)!.startsWith("/editorial/")} sizes="min(88vw, 900px)" priority/>}
            </div>
            <button type="button" className="product-lightbox-arrow next" onClick={() => setActiveImage((activeImage + 1) % gallery.length)} aria-label="Next image">›</button>
            <p aria-live="polite">{activeImage + 1} / {gallery.length}</p>
          </div>
        </div>}

        <section className="product-info">
          <p className="product-breadcrumb"><Link href="/collections">Shop</Link> / {isShoe ? <><Link href="/collections/shoes">Shoes</Link>{product.subcategory ? <> / <Link href="/collections/heels">{product.subcategory}</Link></> : null}</> : product.category}</p>
          <div className="product-title-row"><h1>{product.name}</h1><SaveButton slug={product.slug} category={product.category} name={product.name}/></div>
          {selectedPrice > 0 && <div className="product-price"><span>{formatMoney(selectedPrice)}</span>{product.compareAt && <del>{formatMoney(product.compareAt)}</del>}</div>}
          <p className="product-intro">{product.description || "An effortless AMB essential designed with a softly structured silhouette and an easy, feminine finish."}</p>

          {isShoe && heelOptions.length > 1 && <fieldset className="option-group"><legend><strong>Heel height:</strong> {heelHeightCm} cm</legend><div className="size-options">{heelOptions.map((height) => <button type="button" key={height} className={heelHeightCm === height ? "selected" : ""} onClick={() => selectHeelHeight(height)}>{height} cm</button>)}</div></fieldset>}

          <fieldset className="option-group">
            <legend><strong>{isShoe ? "AMB Size" : "Size"}:</strong> {size}</legend>
            <div className="size-options">
              {sizes.map((item) => {
                const isRecommended = Boolean(fitRecommendation?.supported && !fitRecommendation.isOneSize && fitRecommendation.recommendedSize === item);
                return (
                  <button
                    type="button"
                    key={item}
                    className={`${size === item ? "selected" : ""}${isRecommended ? " recommended" : ""}`}
                    onClick={() => setSize(item)}
                  >
                    {item}
                    {isRecommended && <em className="size-rec-dot" aria-label="Recommended for your fit">★</em>}
                  </button>
                );
              })}
            </div>
            <div className="size-help-links">
              {isShoe ? (
                <Link className="shoe-size-link" href="/size-guide#shoes">Shoe Size Guide</Link>
              ) : (
                <SizeFinder
                  product={product}
                  sizes={sizes}
                  onSelect={setSize}
                  externalOpen={fitModalOpen}
                  onExternalClose={() => setFitModalOpen(false)}
                  activeTab={fitModalTab}
                  onTabChange={setFitModalTab}
                  hideTrigger
                />
              )}
            </div>
          </fieldset>

          {!isShoe && (
            <div className="pdp-fit-banner" aria-live="polite">
              {fitRecommendation?.supported ? (
                <>
                  <div className="pdp-fit-banner-copy">
                    <span className="pdp-fit-kicker">YOUR PERSONAL FIT MATCH</span>
                    <strong>{fitRecommendation.headline}</strong>
                    <small>{fitRecommendation.hemline.note}</small>
                  </div>
                  <div className="pdp-fit-banner-actions">
                    {!fitRecommendation.isOneSize && size !== fitRecommendation.recommendedSize && sizes.includes(fitRecommendation.recommendedSize) && (
                      <button type="button" className="pdp-fit-apply" onClick={() => setSize(fitRecommendation.recommendedSize)}>
                        Apply {fitRecommendation.recommendedSize}
                      </button>
                    )}
                    <button type="button" className="text-link" onClick={() => { setFitModalTab("profile"); setFitModalOpen(true); }}>Adjust Fit</button>
                    <button type="button" className="text-link" onClick={() => { setFitModalTab("proportion"); setFitModalOpen(true); }}>Length Preview</button>
                    <button type="button" className="text-link" onClick={() => { setFitModalTab("mirror"); setFitModalOpen(true); }}>Color Mirror</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="pdp-fit-banner-copy">
                    <span className="pdp-fit-kicker">DYNAMIC FIT &amp; STYLE ADVISOR</span>
                    <strong>Find your exact size in 20 seconds — no tape needed</strong>
                    <small>Get your recommended size, hemline preview for your height &amp; private local color mirror.</small>
                  </div>
                  <div className="pdp-fit-banner-actions">
                    <button type="button" className="pdp-fit-apply" onClick={() => { setFitModalTab("profile"); setFitModalOpen(true); }}>Find My Size</button>
                    <button type="button" className="text-link" onClick={() => { setFitModalTab("mirror"); setFitModalOpen(true); }}>Color Mirror</button>
                  </div>
                </>
              )}
            </div>
          )}

          <fieldset className="option-group"><legend><strong>Color:</strong> {color.name}</legend><div className="color-options">{colors.map((item) => <button type="button" key={item.name} className={color.name === item.name ? "selected" : ""} onClick={() => setColor(item)} aria-label={item.name}><span style={{ backgroundColor: item.value }}/></button>)}</div></fieldset>

          {isShoe ? <div className="shoe-fit-summary"><div><span>Size system</span><strong>AMB numbered sizing</strong></div><div><span>Style</span><strong>{product.subcategory || "Shoes"}</strong></div>{(heelHeightCm ?? product.heelHeightCm) ? <div><span>Heel height</span><strong>{heelHeightCm ?? product.heelHeightCm} cm</strong></div> : null}<div><span>Fit tip</span><strong>Measure foot length first</strong></div></div> : null /* the old "How it fits" meter was the same static "Regular" for every piece; fit guidance lives in the Size Finder */}

          <div className="quantity-block"><span>Quantity</span><div><button type="button" disabled={unavailable || purchaseQuantity <= 1} onClick={() => setQuantity(Math.max(1, purchaseQuantity - 1))} aria-label="Decrease quantity">−</button><span>{purchaseQuantity}</span><button type="button" disabled={unavailable || purchaseQuantity >= quantityLimit} onClick={() => setQuantity(purchaseQuantity + 1)} aria-label="Increase quantity">+</button></div></div>
          <p className="stock-line"><i/> {deliveryRestricted ? "U.S. delivery only" : unavailable ? "Sold Out" : !preparationNotice && typeof activeStock === "number" && activeStock <= 5 ? `Only ${activeStock} left` : "Available to order"}</p>
          {preparationNotice && <p className="product-intro" data-preparation-notice>{preparationNotice}</p>}
          <div className="trust-line pdp-delivery-box" data-delivery-estimate data-delivery-source={deliveryEstimate.isSupplierLinked ? "dynamic" : "market-default"} data-ships-from-us={shipsFromUs ? "true" : "false"}>
            {(shipsFromUs || deliveryEstimate.isFast) && (
              <div className="pdp-delivery-badges">
                {shipsFromUs && <span className="pdp-us-badge">Ships from U.S.</span>}
                {deliveryEstimate.isFast && <span className="pdp-fast-badge">Faster Delivery</span>}
              </div>
            )}
            <p>{deliveryLine}</p>
            <small>
              {prepSummary}<Link href="/shipping">Shipping details</Link>
              {" · "}
              <button type="button" className="pdp-date-toggle" onClick={() => setShowDateCheck((prev) => !prev)}>
                {showDateCheck ? "Hide date check" : "Need it for a specific date?"}
              </button>
            </small>
            {showDateCheck && (
              <div className="pdp-date-checker">
                <label>
                  <span>Your event date</span>
                  <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
                </label>
                {deliveryEstimate.eventLabel && (
                  <strong className={`pdp-date-status is-${deliveryEstimate.eventStatus || "on-time"}`}>
                    {deliveryEstimate.eventLabel}
                  </strong>
                )}
              </div>
            )}
          </div>
          <p className="trust-line" data-returns>30-day returns · unworn, with original tags · <Link href="/returns">See return policy</Link></p>
          <button className="add-button" type="button" disabled={unavailable} onClick={addToBag}>{deliveryRestricted ? "U.S. delivery only" : unavailable ? "Sold Out" : `Add to Bag · ${formatMoney(selectedPrice * purchaseQuantity)}`}</button>
          <button className="buy-button" type="button" disabled={unavailable} onClick={() => void buyNow(product, { size, color: color.name, quantity: purchaseQuantity, heelHeightCm: isShoe ? (heelHeightCm ?? product.heelHeightCm) : undefined })}>Buy Now</button>

          <div className="secure-box"><strong>Secure checkout</strong><span>Encrypted payment processing · Powered by Stripe</span><PaymentMarks /></div>
          <div className="product-accordions">
            <details open><summary>Details</summary><p>{product.materials || "Designed for repeat wear with a timeless silhouette, thoughtful seaming and an easy feel."}</p></details>
            <details><summary>Size & Fit</summary>{isShoe ? <ShoeSizeGuide compact/> : <p>Use the available sizes and garment measurements shown for this product. Our size guide includes US, CA, UK, AU and NZ conversions.</p>}</details>
            <details><summary>Product Care</summary><p>{product.care || "Follow the care label attached to the item to preserve color, shape and finish."}</p></details>
            <details><summary>Shipping & Returns</summary>{preparationNotice && <p>{preparationNotice}</p>}<p>{deliveryEstimate.isSupplierLinked ? `Estimated total delivery for this piece to ${marketCountry}: ${deliveryEstimate.windowLabel}${deliveryEstimate.prepMinDays > 0 ? ` (includes ${deliveryEstimate.prepMinDays}-day order preparation before dispatch)` : ""}. ` : deliveryEstimate.prepMinDays > 0 ? `Orders are prepared within ${deliveryEstimate.prepMinDays} days before dispatch. ` : ""}Standard regional transit estimates: United States and Canada 12–18 business days · United Kingdom 10–21 · Australia and New Zealand 12–21. Estimates, not guarantees. <Link href="/shipping">Shipping details</Link> · <Link href="/returns">Return policy</Link></p></details>
          </div>
          <p className="trust-line" data-ask-us>Questions about fit or shipping? DM us on Instagram <a href="https://www.instagram.com/ambb.outique/" target="_blank" rel="noopener noreferrer">@ambb.outique</a> or email <a href="mailto:info@ambboutique.online">info@ambboutique.online</a></p>
          <div className="product-help"><Link href="/contact">Contact us</Link><HolidayAwareLocation /></div>
        </section>
      </div>

      <ProductReviews product={product}/>
      <StyleMatches product={product} catalog={products}/>

      {completeLook.length > 0 && <section className="section shell product-recommendations" data-reveal><div className="section-heading centered"><div><p>SELECTED FOR THIS LOOK</p><h2>Complete the Look</h2></div></div><div className="product-row">{completeLook.map((item) => <ProductCard key={item.slug} product={item} compact />)}</div></section>}
      <section className="product-campaign" data-reveal><div><p>THE AMB EDIT</p><h2>More to discover</h2><span>New silhouettes and finishing touches, curated for warm days and easy nights.</span><Link className="button light" href="/collections">Explore the Collection</Link></div></section>
      <section className="collection-explore shell product-explore" data-reveal><p>SHOP BY CATEGORY</p><h2>More to Explore</h2><div><Link href="/collections/dresses" className="category-one q1"><span>Dresses<small>Effortless silhouettes</small></span></Link><Link href="/collections/rompers-playsuits" className="category-one q3"><span>Playsuits<small>One-and-done style</small></span></Link><Link href="/collections/heels" className="category-one q2"><span>Heels<small>Polished finishing touch</small></span></Link></div></section>
      {answers}
      <Footer />
    </main>
  );
}

/** A cidade não aparece em nenhum lugar da loja (pedido do André, 03/12/2026). */
function HolidayAwareLocation() {
  return <span suppressHydrationWarning>Ships to the US, CA, UK, AU & NZ</span>;
}
