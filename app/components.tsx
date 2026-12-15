"use client";

import { useEffect, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizedPath, marketFromPath } from "./market-path";
import { Product } from "./data";
import { hasPriceRange, productPrice } from "./product-pricing";
import { isBlackFriday, MarketCode, marketCodes, markets, US_FREE_SHIPPING_THRESHOLD_USD } from "./commerce";
import { useStore } from "./store-provider";
import { useSavedItems } from "./saved-items";
import { NewsletterForm } from "./newsletter-form";
import { PaymentMarks } from "./payment-marks";
import { HolidayDesktopNav, HolidayMobileTiles, useHolidayWindow } from "./holiday-window/holiday-menu";
import { useValentineHomeHref, useValentineWindow } from "./valentine-window/valentine-context";
import { ValentineDesktopNav, ValentineMobileTiles } from "./valentine-window/valentine-menu";

const SHOE_ATLAS_PRODUCT_COUNT = 27;

export type ProductImageSource = Pick<Product, "images" | "gallerySprite" | "galleryAtlasIndex" | "galleryAtlasCount" | "heelAtlasIndex">;
export type ProductCardProduct = ProductImageSource & Pick<Product, "slug" | "name" | "price" | "sizePrices" | "compareAt" | "badge" | "stock" | "sheet" | "quadrant" | "colors" | "rating" | "shipsToUsOnly">;

export function getDirectProductImage(product: ProductImageSource, view = 0): string | undefined {
  const firstImage = product.images?.[0];
  if (!firstImage) return undefined;
  const normalized = (image: string) => image.startsWith("/") ? image.split("?")[0] : image;
  if (!product.gallerySprite) return normalized(product.images?.[view] || firstImage);
  if (product.images?.length !== 1 && view === 0) return normalized(firstImage);
  return undefined;
}

export function getProductImageStyle(product: ProductImageSource, view = 0): CSSProperties | undefined {
  const firstImage = product.images?.[0];
  if (!firstImage) return undefined;

  const singleImageSprite = Boolean(product.gallerySprite && product.images?.length === 1);

  // Normal products use their exact image directly. Editorial products with a
  // single source image are intentionally excluded here so view 0 is cropped to
  // the first cell instead of displaying the whole contact sheet/atlas.
  if ((!singleImageSprite && view === 0) || !product.gallerySprite) {
    const image = product.images?.[view] || firstImage;
    const isEditorialAsset = image.startsWith("/editorial/") || image.startsWith("/products/");
    return {
      backgroundImage: `url(${image})`,
      backgroundSize: "contain",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
      backgroundColor: "#f5efe5",
      ...(isEditorialAsset ? {} : { backgroundBlendMode: "multiply" as const }),
    };
  }

  const sprite = product.images?.[1] || firstImage;
  const { columns, rows, viewWidth, viewHeight } = product.gallerySprite;
  const count = Math.max(1, columns * rows);
  const spriteView = Math.min(Math.max(singleImageSprite ? view : view - 1, 0), count - 1);
  const col = spriteView % columns;
  const row = Math.floor(spriteView / columns);

  // User-approved atlas: each product occupies one complete 2x3 block. This is
  // used by the exact Bags and Shoes sheets supplied by the store owner.
  if (typeof product.galleryAtlasIndex === "number" && typeof product.galleryAtlasCount === "number") {
    const atlasRows = rows * product.galleryAtlasCount;
    const atlasRow = product.galleryAtlasIndex * rows + row;
    const x = columns === 1 ? 0 : (col / (columns - 1)) * 100;
    const y = atlasRows === 1 ? 0 : (atlasRow / (atlasRows - 1)) * 100;

    return {
      backgroundImage: `url(${sprite})`,
      backgroundSize: `${columns * 100}% ${atlasRows * 100}%`,
      backgroundPosition: `${x}% ${y}%`,
      backgroundRepeat: "no-repeat",
      backgroundColor: "#f5efe5",
      aspectRatio: `${viewWidth} / ${viewHeight}`,
    };
  }

  // Existing Shoes atlas. Every product occupies one 2x3 block.
  if (typeof product.heelAtlasIndex === "number") {
    const atlasRows = rows * SHOE_ATLAS_PRODUCT_COUNT;
    const atlasRow = product.heelAtlasIndex * rows + row;
    const x = columns === 1 ? 0 : (col / (columns - 1)) * 100;
    const y = atlasRows === 1 ? 0 : (atlasRow / (atlasRows - 1)) * 100;

    return {
      backgroundImage: `url(${sprite})`,
      backgroundSize: `${columns * 100}% ${atlasRows * 100}%`,
      backgroundPosition: `${x}% ${y}%`,
      backgroundRepeat: "no-repeat",
      backgroundColor: "#f5efe5",
      aspectRatio: `${viewWidth} / ${viewHeight}`,
    };
  }

  // Generic editorial sheets crop one clean cell per view.
  const x = columns === 1 ? 0 : (col / (columns - 1)) * 100;
  const y = rows === 1 ? 0 : (row / (rows - 1)) * 100;

  return {
    backgroundImage: `url(${sprite})`,
    backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${x}% ${y}%`,
    backgroundRepeat: "no-repeat",
    backgroundColor: "#f5efe5",
    aspectRatio: `${viewWidth} / ${viewHeight}`,
  };
}

function Icon({ name }: { name: "search" | "user" | "bag" }) {
  if (name === "search") return <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>;
  if (name === "user") return <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5.5 20c.7-4.1 3-6 6.5-6s5.8 1.9 6.5 6"/></svg>;
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>;
}

function SavedLink() {
  const { saved } = useSavedItems();
  return <Link href="/saved" aria-label={`Saved pieces${saved.length ? ` (${saved.length})` : ""}`} className="bag-button saved-link"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>{saved.length > 0 && <span>{saved.length}</span>}</Link>;
}

function SocialIcon({ name }: { name: "instagram" | "tiktok" }) {
  if (name === "instagram") return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.25"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>;
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15.5 3c.4 2.5 1.8 4 4.5 4.2v3.1c-1.7 0-3.2-.5-4.5-1.4v6.2a6.1 6.1 0 1 1-5.3-6v3.2a3 3 0 1 0 2.1 2.8V3h3.2Z" fill="currentColor" stroke="none"/></svg>;
}

export function Header() {
  const { openCart, cartCount, market, setMarket, formatMoney } = useStore();
  const blackFriday = isBlackFriday();
  const holidayLabel = blackFriday ? "Black Friday" : "Holiday Edit";
  // Layout de fim de ano até 01/01/2027; Valentine's Day (quando habilitado) de 02/01 até 14/02; depois volta o menu normal.
  const valentineWindow = useValentineWindow();
  const valentineHomeHref = useValentineHomeHref();
  const holidayWindow = useHolidayWindow() && !valentineWindow;
  useEffect(() => {
    document.documentElement.classList.toggle("hw-season", holidayWindow);
    document.documentElement.classList.toggle("vw-season", valentineWindow);
  }, [holidayWindow, valentineWindow]);
  return (
    <>
      <div className="announcement">
        <div className="social-mini" aria-label="Social media">
          <a href="https://www.instagram.com/ambb.outique/" target="_blank" rel="noopener noreferrer" aria-label="AMB Boutique on Instagram"><SocialIcon name="instagram" /></a>
          <a href="https://www.tiktok.com/@ambb.outique" target="_blank" rel="noopener noreferrer" aria-label="AMB Boutique on TikTok"><SocialIcon name="tiktok" /></a>
        </div>
        <p suppressHydrationWarning>
          {blackFriday
            ? <Link className="announcement-link" href="/holiday">BLACK FRIDAY · 20% OFF · 25% OFF $200+ · SHOP THE EDIT</Link>
            : market === "US"
              ? `COMPLIMENTARY U.S. SHIPPING ON ORDERS ${formatMoney(US_FREE_SHIPPING_THRESHOLD_USD)}+`
              : `NOW SHOPPING FOR ${markets[market].country.toUpperCase()}`}
        </p>
        <label className="market"><span aria-hidden="true">{markets[market].flag}</span><select aria-label="Market and currency" value={market} onChange={(event) => setMarket(event.target.value as MarketCode)}>{marketCodes.map((code) => <option value={code} key={code}>{markets[code].currency} {code === "UK" ? "£" : "$"}</option>)}</select></label>
      </div>
      <header className="site-header">
        <div className="header-main shell">
          <details className={`mobile-menu${valentineWindow ? " vw-valentine" : holidayWindow ? " hw-holiday" : ""}`}>
            <summary aria-label="Open menu">☰</summary>
            <div>
              {valentineWindow ? <ValentineMobileTiles /> : holidayWindow ? <HolidayMobileTiles /> : null}
              <Link href={valentineWindow ? valentineHomeHref : "/"}>Home</Link>
              <Link className="sale-nav" href={valentineWindow ? "/valentine" : "/holiday"} suppressHydrationWarning>{valentineWindow ? "Valentine Edit" : holidayLabel}</Link>
              {(holidayWindow || valentineWindow) && <Link href="/gift-cards">E-Gift Cards</Link>}
              <Link href="/collections/new-in">New In</Link>
              <Link href="/fit-finder">Fit Studio</Link>
              <Link href="/collections/dresses">Dresses</Link>
              <Link href="/collections/tops-blouses">Tops & Blouses</Link>
              <Link href="/collections/sets">Matching Sets</Link>
              <Link href="/collections/rompers-playsuits">Rompers & Playsuits</Link>
              <Link href="/collections/skirts">Skirts</Link>
              <Link href="/collections/pants">Pants</Link>
              <Link href="/collections/shorts">Shorts</Link>
              <Link href="/collections/bags">Bags</Link>
              <details className="mobile-submenu"><summary>Shoes</summary><div><Link href="/collections/shoes">All Shoes</Link><Link href="/collections/heels">Heels</Link><Link href="/size-guide#shoes">Shoe Size Guide</Link></div></details>
              <Link className="sale-nav" href="/sale">Sale</Link>
              <Link href="/about">Our Story</Link>
              <Link href="/contact">Contact</Link>
            </div>
          </details>
          <Link className="wordmark" href={valentineWindow ? valentineHomeHref : "/"} aria-label="AMB Boutique home">AMB <span>BOUTIQUE</span></Link>
          <div className="header-actions">
            <Link href="/search" aria-label="Search"><Icon name="search" /></Link>
            <Link href="/account" aria-label="My AMB Closet"><Icon name="user" /></Link>
            <SavedLink />
            <button aria-label="Shopping bag" className="bag-button" onClick={openCart}><Icon name="bag" /><span>{cartCount}</span></button>
          </div>
        </div>
        {valentineWindow ? <ValentineDesktopNav /> : holidayWindow ? <HolidayDesktopNav /> : <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link className="sale-nav" href="/holiday" suppressHydrationWarning>{holidayLabel}</Link>
          <Link href="/collections/new-in">New In</Link>
          <Link href="/collections/dresses">Dresses</Link>
          <Link href="/collections/tops-blouses">Tops & Blouses</Link>
          <Link href="/collections/sets">Matching Sets</Link>
          <Link href="/collections/bags">Bags</Link>
          <div className="nav-mega">
            <Link href="/collections/shoes">Shoes <span aria-hidden="true">⌄</span></Link>
            <div className="mega-panel" aria-label="Shoes menu">
              <div><strong>Shop Shoes</strong><Link href="/collections/shoes">All Shoes</Link><Link href="/collections/heels">Heels</Link></div>
              <div><strong>Find Your Fit</strong><p>Compare EU, US/CA, UK and AU/NZ sizing before choosing your pair.</p><Link className="mega-size-link" href="/size-guide#shoes">Shoe Size Guide</Link></div>
            </div>
          </div>
          <Link className="sale-nav" href="/sale">Sale</Link>
          <Link href="/fit-finder">Fit Studio</Link>
          <Link href="/about">Our Story</Link>
        </nav>}
      </header>
    </>
  );
}

export function ProductCard({ product, compact = false }: { product: ProductCardProduct; compact?: boolean }) {
  const { formatMoney, market, isProductUsWarehouse } = useStore();
  const directImage = getDirectProductImage(product, 0);
  const shipsFromUs = market === "US" && isProductUsWarehouse(product.slug);
  const badge = product.stock === 0 ? "Sold Out" : product.badge;
  // Na loja de um país o card leva para a página do produto da mesma loja (/uk/products/...).
  const pathname = usePathname();
  const productHref = localizedPath(`/products/${product.slug}`, marketFromPath(pathname) ?? "US");
  if (product.shipsToUsOnly && market !== "US") return null;
  return (
    <article className={`product-card${compact ? " compact" : ""}`} data-product-slug={product.slug}>
      <Link href={productHref} className={`product-photo sheet-${product.sheet} q${product.quadrant}${directImage ? " has-direct-image" : ""}`} style={directImage ? undefined : getProductImageStyle(product, 0)} aria-label={`View ${product.name}`} data-track={`view-product:${product.slug}`}>
        {directImage && <Image className="product-card-image" src={directImage} alt={product.name} fill sizes={compact ? "(max-width: 560px) 50vw, (max-width: 900px) 50vw, 25vw" : "(max-width: 560px) 50vw, (max-width: 900px) 50vw, 33vw"}/>}
        {badge && <span className={`product-badge${badge === "New" || badge === "Just In" ? " dark" : ""}`}>{badge}</span>}
        <span className="quick-shop">View Product</span>
      </Link>
      <div className="product-meta">
        <Link href={productHref}>{product.name}</Link>
        {product.price > 0 && <div className="price-row">
          <span className={product.compareAt ? "sale-price" : ""}>{hasPriceRange(product) ? "From " : ""}{formatMoney(productPrice(product))}</span>
          {product.compareAt && <del>{formatMoney(product.compareAt)}</del>}
        </div>}
        {shipsFromUs && <p className="product-origin-tag">Ships from U.S.</p>}
        <div className="swatches" aria-label="Available colors">
          {product.colors.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
        </div>
        {product.rating && <div className="stars" aria-label={`${product.rating} out of 5 stars`}>★★★★★</div>}
      </div>
    </article>
  );
}

export function Footer() {
  // Sem cidade em nenhum lugar da loja (pedido do André, 03/12/2026).
  return (
    <footer className="footer" id="about">
      <div className="footer-grid shell">
        <div><Link className="footer-logo" href="/">AMB BOUTIQUE</Link><p>Contemporary women’s style, thoughtfully curated by founder Ana Paula Maciel.</p></div>
        <div><h3>Shop</h3><Link href="/collections/new-in">New In</Link><Link href="/collections/dresses">Dresses</Link><Link href="/collections/tops-blouses">Tops & Blouses</Link><Link href="/collections/sets">Matching Sets</Link><Link href="/collections/rompers-playsuits">Rompers & Playsuits</Link><Link href="/collections/skirts">Skirts</Link><Link href="/collections/pants">Pants & Trousers</Link><Link href="/collections/shorts">Shorts</Link><Link href="/collections/bags">Bags</Link><Link href="/collections/shoes">Shoes</Link><Link href="/collections/heels">Heels</Link></div>
        <div><h3>Customer Care</h3><Link href="/fit-finder">Fit Studio</Link><Link href="/contact">Contact Us</Link><Link href="/shipping">Shipping</Link><Link href="/returns">Returns</Link><Link href="/size-guide">Size Guide</Link><Link href="/faq">FAQ</Link><Link href="/track-order">Track an Order</Link><Link href="/gift-cards">E-Gift Cards</Link></div>
        <div><h3>About & Legal</h3><Link href="/about">Our Story</Link><Link href="/journal">Journal</Link><Link href="/guides">Style Guides</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/cookies">Cookie Preferences</Link><Link href="/accessibility">Accessibility</Link></div>
        <div><h3>Stay in the know</h3><p>New arrivals, private offers and style notes.</p><NewsletterForm compact/><a href="mailto:info@ambboutique.online" suppressHydrationWarning>info@ambboutique.online</a></div>
      </div>
      <div className="footer-bottom shell"><span>© 2026 AMB BOUTIQUE</span><nav className="footer-markets" aria-label="Delivery by country"><Link href="/ship-to/united-states">US · USD</Link><Link href="/ship-to/canada">Canada · CAD</Link><Link href="/ship-to/united-kingdom">UK · GBP</Link><Link href="/ship-to/australia">Australia · AUD</Link><Link href="/ship-to/new-zealand">New Zealand · NZD</Link></nav><span><PaymentMarks compact/></span></div>
    </footer>
  );
}
