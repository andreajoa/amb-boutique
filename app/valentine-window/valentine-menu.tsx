"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { discountTiers, FIRST_ORDER_CODE, FIRST_ORDER_DISCOUNT_PERCENT, US_FREE_SHIPPING_THRESHOLD_USD } from "../commerce";
import { holidayFontClass } from "../holiday-window/fonts";
import { valentineDeliveryOpen } from "../valentine/window";
import { useValentineHomeHref } from "./valentine-context";
import "./valentine-menu.css";

type Tile = { href: string; image?: string; title: string; note: string; contain?: boolean; giftCard?: boolean; badge?: string };
type Mega = {
  label: string;
  href: string;
  highlight?: boolean;
  promoLine?: string;
  columns: Array<{ title: string; links: Array<[string, string]> }>;
  tiles: Tile[];
};

export const valentineMenus: Mega[] = [
  {
    label: "Valentine Shop",
    href: "/valentine",
    highlight: true,
    promoLine: `U.S. orders placed by Jan 19 arrive before Feb 14 · Spend & Save up to ${discountTiers.at(-1)!.percent}% off automatically`,
    columns: [
      {
        title: "Shop by mood",
        links: [
          ["The Valentine's Day Edit", "/valentine"],
          ["Mood 01 · Crimson Tailoring", "/valentine/crimson-edit"],
          ["Mood 02 · Blush & Rose Knits", "/valentine/blush-rose"],
          ["Mood 03 · Wine & Bordeaux", "/valentine/midnight-velvet"],
          ["Date-Night Dresses", "/valentine/date-night-dresses"],
          ["Galentine's Night Out", "/valentine/galentines"],
        ],
      },
      {
        title: "Valentine gifting",
        links: [
          ["Gifts Under $50", "/valentine/gifts-under-50"],
          ["Gifts Under $100", "/valentine/gifts-under-100"],
          ["Gifts She'll Keep", "/valentine/gifts-for-her"],
          ["Bags & Occasion Heels", "/valentine/bow-heels-and-bags"],
          ["Instant E-Gift Cards", "/gift-cards"],
        ],
      },
    ],
    tiles: [
      { href: "/valentine/crimson-edit", image: "/products/double-breasted-blazer-midi-dress-red/front.webp", title: "The Crimson Edit", note: "Sculpted red blazer midis", badge: "MOOD 01" },
      { href: "/valentine/blush-rose", image: "/products/v-neck-gathered-sleeve-sweater-midi-dress-pink/front.webp", title: "Blush & Rose Knits", note: "Soft pink winter knits", badge: "MOOD 02" },
      { href: "/valentine/midnight-velvet", image: "/products/veradis-belted-ribbed-turtleneck-dress-wine/front-reviewed.webp", title: "Wine & Bordeaux", note: "Belted rib-knit & leather", badge: "MOOD 03" },
      { href: "/gift-cards", title: "Valentine e-gift card", note: "Delivered by email in minutes", giftCard: true },
    ],
  },
  {
    label: "New In",
    href: "/collections/new-in",
    promoLine: "Latest winter & date-night arrivals · Updated weekly with verified human-model galleries",
    columns: [
      {
        title: "Just arrived",
        links: [
          ["All New Arrivals", "/collections/new-in"],
          ["New Date-Night Dresses", "/valentine/date-night-dresses"],
          ["New Sweaters & Knitwear", "/collections/knitwear"],
          ["New Coats & Tops", "/collections/tops-blouses"],
          ["New Matching Sets", "/collections/sets"],
        ],
      },
      {
        title: "New accessories",
        links: [
          ["New Quilted & Winged Bags", "/collections/bags"],
          ["Pointed Buckle Pumps", "/collections/heels"],
          ["Jumpsuits & Playsuits", "/collections/rompers-playsuits"],
          ["20-Second Fit Studio", "/fit-finder"],
        ],
      },
    ],
    tiles: [
      { href: "/products/double-breasted-blazer-midi-dress-red", image: "/products/double-breasted-blazer-midi-dress-red/front.webp", title: "Blazer midi dress — Red", note: "$94.90 · New In", badge: "NEW IN" },
      { href: "/products/belted-faux-leather-shirt-coat-burgundy", image: "/products/belted-faux-leather-shirt-coat-burgundy/front.webp", title: "Belted shirt coat — Burgundy", note: "$160.90 · New In", badge: "NEW IN" },
      { href: "/products/open-collar-shaped-waist-knit-midi-dress-black", image: "/products/open-collar-shaped-waist-knit-midi-dress-black/front.webp", title: "Open-collar knit midi", note: "$145.90 · New In", badge: "NEW IN" },
      { href: "/products/twinbird-quilted-chain-bag-pink", image: "/products/twinbird-quilted-chain-bag-pink/front.webp", title: "Twinbird chain bag — Pink", note: "$94.90 · New In", contain: true, badge: "NEW IN" },
    ],
  },
  {
    label: "Dresses",
    href: "/collections/dresses",
    promoLine: "From winter sweater midis and blazer tailoring to evening column gowns",
    columns: [
      {
        title: "By silhouette",
        links: [
          ["All Dresses", "/collections/dresses"],
          ["Valentine Date-Night Dresses", "/valentine/date-night-dresses"],
          ["Blazer & Tailored Midis", "/valentine/crimson-edit"],
          ["Sweater & Rib-Knit Dresses", "/valentine/blush-rose"],
          ["Wine & After-Dark Dresses", "/valentine/midnight-velvet"],
        ],
      },
      {
        title: "By occasion",
        links: [
          ["February 14 Dinner", "/valentine/date-night-dresses"],
          ["February 13 Galentine's", "/valentine/galentines"],
          ["Under $100 Dresses", "/valentine/gifts-under-100"],
          ["Find Your Size (Fit Studio)", "/fit-finder"],
          ["Size Conversion Guide", "/size-guide"],
        ],
      },
    ],
    tiles: [
      { href: "/products/v-neck-gathered-sleeve-sweater-midi-dress-pink", image: "/products/v-neck-gathered-sleeve-sweater-midi-dress-pink/front.webp", title: "Gathered-sleeve midi", note: "Soft blush pink · $119.90" },
      { href: "/products/veradis-belted-ribbed-turtleneck-dress-wine", image: "/products/veradis-belted-ribbed-turtleneck-dress-wine/front-reviewed.webp", title: "Veradis belted turtleneck", note: "Midnight wine · $108.90" },
      { href: "/products/off-shoulder-lace-hem-sweater-dress-black", image: "/products/off-shoulder-lace-hem-sweater-dress-black/front.webp", title: "Lace-hem sweater dress", note: "Chantilly lace · $79.90" },
      { href: "/products/veradis-belted-ribbed-turtleneck-dress-fuchsia", image: "/products/veradis-belted-ribbed-turtleneck-dress-fuchsia/front-reviewed.webp", title: "Veradis belted midi", note: "Bold fuchsia · $108.90" },
    ],
  },
  {
    label: "Clothing & Knits",
    href: "/collections/knitwear",
    promoLine: "Cozy cardigans, belted faux-leather coats, two-piece knit sets and tailored separates",
    columns: [
      {
        title: "Categories",
        links: [
          ["Knitwear & Cardigans", "/collections/knitwear"],
          ["Tops, Blouses & Coats", "/collections/tops-blouses"],
          ["Matching Two-Piece Sets", "/collections/sets"],
          ["Jumpsuits & Playsuits", "/collections/rompers-playsuits"],
          ["Skirts", "/collections/skirts"],
          ["Pants & Trousers", "/collections/pants"],
        ],
      },
      {
        title: "Curated edits",
        links: [
          ["New In Apparel", "/collections/new-in"],
          ["Galentine's Separates", "/valentine/galentines"],
          ["Sale & Archive", "/sale"],
          ["Our Story", "/about"],
        ],
      },
    ],
    tiles: [
      { href: "/products/belted-faux-leather-shirt-coat-burgundy", image: "/products/belted-faux-leather-shirt-coat-burgundy/front.webp", title: "Belted shirt coat", note: "Bordeaux leather · $160.90" },
      { href: "/products/lysette-contrast-trim-dress-set-burgundy", image: "/products/lysette-contrast-trim-dress-set-burgundy/front-reviewed.webp", title: "Lysette two-piece set", note: "Burgundy & ivory · $74.90" },
      { href: "/products/ravelyn-brushed-longline-cardigan-pink", image: "/products/ravelyn-brushed-longline-cardigan-pink/front.webp", title: "Ravelyn brushed cardigan", note: "Blush pink · $79.90" },
      { href: "/products/stand-collar-wide-leg-jumpsuit-navy", image: "/products/stand-collar-wide-leg-jumpsuit-navy/front.webp", title: "Stand-collar jumpsuit", note: "Evening navy · $147.90" },
    ],
  },
  {
    label: "Bags & Heels",
    href: "/valentine/bow-heels-and-bags",
    promoLine: `Complimentary U.S. shipping over $${US_FREE_SHIPPING_THRESHOLD_USD} · Easy 30-day returns on every order`,
    columns: [
      {
        title: "Handbags",
        links: [
          ["Valentine Bags & Heels", "/valentine/bow-heels-and-bags"],
          ["All Handbags & Totes", "/collections/bags"],
          ["Gifts Under $100", "/valentine/gifts-under-100"],
          ["Gifts She'll Keep", "/valentine/gifts-for-her"],
        ],
      },
      {
        title: "Shoes & Jewelry",
        links: [
          ["Occasion Heels & Pumps", "/collections/heels"],
          ["All Shoes", "/collections/shoes"],
          ["Jewelry & Gifts Under $50", "/valentine/gifts-under-50"],
          ["International Shoe Size Guide", "/size-guide#shoes"],
        ],
      },
    ],
    tiles: [
      { href: "/products/twinbird-quilted-chain-bag-pink", image: "/products/twinbird-quilted-chain-bag-pink/front.webp", title: "Twinbird quilted chain bag", note: "Blush pink · $94.90", contain: true },
      { href: "/products/winged-top-handle-tote-burgundy", image: "/products/winged-top-handle-tote-burgundy/front.webp", title: "Winged top-handle tote", note: "Burgundy · $191.90", contain: true },
      { href: "/products/lanyi-structured-three-compartment-satchel-big-red", image: "/products/lanyi-structured-three-compartment-satchel-big-red/front-reviewed.webp", title: "Lanyi structured satchel", note: "Crimson grain · $130.90", contain: true },
      { href: "/products/ravissa-pointed-buckle-pump-scarlet", image: "/products/ravissa-pointed-buckle-pump-scarlet/front.webp", title: "Pointed buckle pump", note: "Scarlet leather · $197.90", contain: true },
    ],
  },
  {
    label: "Gifts & Cards",
    href: "/valentine/gifts-for-her",
    promoLine: `First time at AMB? Use code ${FIRST_ORDER_CODE} for ${FIRST_ORDER_DISCOUNT_PERCENT}% off your first order`,
    columns: [
      {
        title: "By price",
        links: [
          ["Gifts Under $50", "/valentine/gifts-under-50"],
          ["Gifts Under $100", "/valentine/gifts-under-100"],
          ["Gifts She'll Keep (Zero Sizing)", "/valentine/gifts-for-her"],
          ["Complete Valentine Edit", "/valentine"],
        ],
      },
      {
        title: "Instant e-gift cards",
        links: [
          ["Send a Valentine E-Gift Card", "/gift-cards"],
          ["Check Gift Card Balance", "/gift-cards#balance"],
          ["Track an Existing Order", "/track-order"],
          ["Contact Concierge", "/contact"],
        ],
      },
    ],
    tiles: [
      { href: "/gift-cards", title: "Instant Valentine E-Gift Card", note: "$25–$500 · By email in minutes", giftCard: true, badge: "INSTANT" },
      { href: "/products/talienne-paperclip-layered-necklace-gold", image: "/products/talienne-paperclip-layered-necklace-gold/front.webp", title: "Talienne gold necklace", note: "Under $50 · $29.90", contain: true },
      { href: "/products/cora-saddle-bag-red", image: "/editorial/bags/products/cora-saddle-bag-red/01.webp", title: "Cora saddle bag — Red", note: "Zero size guesswork · $140.90", contain: true },
      { href: "/products/stella-evening-bag-pink", image: "/editorial/bags/products/stella-evening-bag-pink/01.webp", title: "Stella blush clutch", note: "Under $100 · $63.90", contain: true },
    ],
  },
];

function TileView({ tile, sizes, onNavigate }: { tile: Tile; sizes: string; onNavigate?: () => void }) {
  return (
    <Link className="vw-tile" href={tile.href} onClick={onNavigate}>
      <span className={`vw-tile-im${tile.contain ? " contain" : ""}${tile.giftCard ? " gift" : ""}`}>
        {tile.badge && <em className="vw-tile-badge">{tile.badge}</em>}
        {tile.image ? (
          <Image src={tile.image} alt="" fill sizes={sizes} />
        ) : (
          <span className="vw-mini-card" aria-hidden="true">
            <span>AMB</span>
            <b>$25–$500</b>
            <small>Valentine card</small>
          </span>
        )}
      </span>
      <strong>{tile.title}</strong>
      <small>{tile.note}</small>
    </Link>
  );
}

export function ValentineDesktopNav() {
  const homeHref = useValentineHomeHref();
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  return (
    <nav
      className="desktop-nav vw-nav"
      aria-label="Main navigation"
      onMouseLeave={() => setOpenMenu(null)}
    >
      <Link href={homeHref}>Home</Link>
      {valentineMenus.map((menu) => {
        const isOpen = openMenu === menu.label;
        return (
          <div
            className={`vw-nav-item${menu.highlight ? " hl" : ""}${isOpen ? " is-open" : ""}`}
            key={menu.label}
            onMouseEnter={() => setOpenMenu(menu.label)}
            onFocus={() => setOpenMenu(menu.label)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpenMenu(null);
            }}
          >
            <Link
              href={menu.href}
              className={`vw-nav-trigger${menu.highlight ? " sale-nav" : ""}`}
              aria-expanded={isOpen}
              onClick={() => setOpenMenu(null)}
            >
              <span>{menu.label}</span>
              <svg className="vw-caret" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2.5 4.5 6 8l3.5-3.5" />
              </svg>
            </Link>
            <div className="vw-mega" aria-label={`${menu.label} mega menu`}>
              <div className="vw-mega-inner shell">
                {menu.columns.map((column) => (
                  <div key={column.title}>
                    <h4>{column.title}</h4>
                    <ul>
                      {column.links.map(([label, href]) => (
                        <li key={href + label}>
                          <Link href={href} onClick={() => setOpenMenu(null)}>
                            {label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <div className="vw-tiles">
                  {menu.tiles.map((tile) => (
                    <TileView
                      key={tile.title}
                      tile={tile}
                      sizes="200px"
                      onNavigate={() => setOpenMenu(null)}
                    />
                  ))}
                </div>
              </div>
              {menu.promoLine && (
                <div className="vw-mega-bar">
                  <div className="shell vw-mega-bar-inner">
                    <span>♥ {menu.promoLine}</span>
                    <Link href={menu.href} onClick={() => setOpenMenu(null)}>
                      Explore all {menu.label} →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
      <Link href="/fit-finder">Fit Studio</Link>
    </nav>
  );
}

export function ValentineMobileTiles() {
  const tiles = valentineMenus[0].tiles;
  return (
    <div className="vw-mobile-tiles">
      <p>The Valentine&apos;s Day Mega Edit</p>
      <div className="vw-tiles">
        {tiles.map((tile) => (
          <TileView key={tile.title} tile={tile} sizes="45vw" />
        ))}
      </div>
      <div className="vw-mobile-accordions">
        {valentineMenus.map((menu) => (
          <details key={menu.label} className="vw-mobile-acc">
            <summary>{menu.label}</summary>
            <div>
              {menu.columns.flatMap((col) => col.links).map(([label, href]) => (
                <Link key={menu.label + href + label} href={href}>
                  {label}
                </Link>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

const VALENTINE_EDIT_LINKS: Array<[string, string]> = [
  ["The Valentine Edit", "/valentine"],
  ["Crimson Tailoring", "/valentine/crimson-edit"],
  ["Blush & Rose Knits", "/valentine/blush-rose"],
  ["Wine & Bordeaux", "/valentine/midnight-velvet"],
  ["Date-Night Dresses", "/valentine/date-night-dresses"],
  ["Galentine's Out", "/valentine/galentines"],
  ["Bags & Heels", "/valentine/bow-heels-and-bags"],
  ["Gifts Under $50", "/valentine/gifts-under-50"],
  ["Gifts Under $100", "/valentine/gifts-under-100"],
  ["Gifts She'll Keep", "/valentine/gifts-for-her"],
  ["E-Gift Cards", "/gift-cards"],
];

type CollectionVisualTheme = {
  worldTop: string;
  worldBottom: string;
  watermark: string;
  cutoutSrc: string;
  accentSrc: string;
  featuredLabel: string;
  featuredHref: string;
  isAccessory?: boolean;
};

function resolveCollectionTheme(pathname: string | null): CollectionVisualTheme {
  const path = (pathname || "").toLowerCase();
  if (path.includes("blush-rose") || path.includes("knitwear") || path.includes("gifts-under-100")) {
    return {
      worldTop: "#772b3b",
      worldBottom: "#2b0c14",
      watermark: "BLUSH",
      cutoutSrc: "/valentine/look-blush.webp",
      accentSrc: "/valentine/prop-bow-blush.webp",
      featuredLabel: "Gathered-Sleeve Blush Sweater Midi · $119.90",
      featuredHref: "/products/v-neck-gathered-sleeve-sweater-midi-dress-pink",
    };
  }
  if (path.includes("midnight-velvet") || path.includes("tops-blouses") || path.includes("sets") || path.includes("pants")) {
    return {
      worldTop: "#49101f",
      worldBottom: "#19050a",
      watermark: "BORDEAUX",
      cutoutSrc: "/valentine/look-burgundy.webp",
      accentSrc: "/valentine/prop-wax-seal.webp",
      featuredLabel: "Veradis Belted Rib-Knit Midi — Wine · $108.90",
      featuredHref: "/products/veradis-belted-ribbed-turtleneck-dress-wine",
    };
  }
  if (path.includes("galentines") || path.includes("new-in") || path.includes("rompers") || path.includes("skirts")) {
    return {
      worldTop: "#611324",
      worldBottom: "#21060d",
      watermark: "NEW IN",
      cutoutSrc: "/valentine/look-lace-noir.webp",
      accentSrc: "/valentine/prop-bow-blush.webp",
      featuredLabel: "Off-Shoulder Lace-Hem Sweater Dress · $79.90",
      featuredHref: "/products/off-shoulder-lace-hem-sweater-dress-black",
    };
  }
  if (path.includes("bow-heels-and-bags") || path.includes("/bags") || path.includes("gifts-for-her")) {
    return {
      worldTop: "#641628",
      worldBottom: "#23070f",
      watermark: "GIFTING",
      cutoutSrc: "/valentine/acc-bag-pink.webp",
      accentSrc: "/valentine/prop-wax-seal.webp",
      featuredLabel: "Twinbird Quilted Chain Bag — Pink · $94.90",
      featuredHref: "/products/twinbird-quilted-chain-bag-pink",
      isAccessory: true,
    };
  }
  if (path.includes("/shoes") || path.includes("/heels") || path.includes("gifts-under-50")) {
    return {
      worldTop: "#5b1120",
      worldBottom: "#1f060c",
      watermark: "ATELIER",
      cutoutSrc: "/valentine/acc-heel-scarlet.webp",
      accentSrc: "/valentine/prop-petal-crimson.webp",
      featuredLabel: "Ravissa Pointed Buckle Pump — Scarlet · $197.90",
      featuredHref: "/products/ravissa-pointed-buckle-pump-scarlet",
      isAccessory: true,
    };
  }
  return {
    worldTop: "#7d1426",
    worldBottom: "#260810",
    watermark: "VALENTINE",
    cutoutSrc: "/valentine/look-crimson.webp",
    accentSrc: "/valentine/prop-wax-seal.webp",
    featuredLabel: "Double-Breasted Blazer Midi — Red · $94.90",
    featuredHref: "/products/double-breasted-blazer-midi-dress-red",
  };
}

const subscribeClock = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
};

export function ValentineCollectionHero({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  const pathname = usePathname();
  const homeHref = useValentineHomeHref();
  const top = discountTiers.at(-1)!;
  const theme = resolveCollectionTheme(pathname);
  const deliveryOpen = useSyncExternalStore(
    subscribeClock,
    () => valentineDeliveryOpen(),
    () => true,
  );

  const seasonalEyebrow =
    eyebrow === "THE AMB EDIT" ? "FEBRUARY 14 · THE VALENTINE'S DAY EDIT" : eyebrow;

  return (
    <section
      className={`vw-coll-hero ${holidayFontClass}`}
      aria-label={title}
      style={
        {
          "--vw-coll-top": theme.worldTop,
          "--vw-coll-bottom": theme.worldBottom,
        } as CSSProperties
      }
    >
      <div className="vw-coll-watermark" aria-hidden="true">
        {theme.watermark}
      </div>
      <div className="vw-coll-ribbon" aria-hidden="true">
        <svg viewBox="0 0 1200 54" preserveAspectRatio="none">
          <path d="M0 24 C220 4, 380 48, 600 22 C820 -2, 980 44, 1200 18" />
        </svg>
      </div>

      <div className="vw-coll-stage shell">
        <div className="vw-coll-copy">
          <nav className="vw-coll-crumbs" aria-label="Collection breadcrumb">
            <Link href={homeHref}>Home</Link>
            <span aria-hidden="true">/</span>
            {pathname !== "/valentine" && (
              <>
                <Link href="/valentine">Valentine Shop</Link>
                <span aria-hidden="true">/</span>
              </>
            )}
            <span aria-current="page">{title}</span>
          </nav>

          <p className="vw-coll-eyebrow">{seasonalEyebrow}</p>
          <h1>{title}</h1>
          {subtitle && <p className="vw-coll-sub">{subtitle}</p>}

          <div className="vw-coll-delivery-pill">
            <span className="vw-coll-heart" aria-hidden="true">♥</span>
            {deliveryOpen ? (
              <span>
                U.S. orders placed by <b>January 19</b> arrive before <b>February 14</b> · Free U.S. shipping over ${US_FREE_SHIPPING_THRESHOLD_USD}
              </span>
            ) : (
              <span>
                Gifting for February 14? <Link href="/gift-cards">Send an instant AMB E-Gift Card</Link> by email in minutes
              </span>
            )}
          </div>

          <div className="vw-coll-tiers" aria-label={`Spend and Save up to ${top.percent}% off automatically at checkout`}>
            <span className="vw-coll-tiers-label">Automatic Spend &amp; Save</span>
            <div className="vw-coll-tier-chips">
              {discountTiers.map((tier) => (
                <span key={tier.threshold}>
                  <b>{tier.percent}%</b> ${tier.threshold}+
                </span>
              ))}
            </div>
          </div>
        </div>

        <Link
          href={theme.featuredHref}
          className={`vw-coll-pedestal${theme.isAccessory ? " is-accessory" : ""}`}
          aria-label={`View featured piece: ${theme.featuredLabel}`}
        >
          <span className="vw-coll-pedestal-frame" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="vw-coll-cutout"
            src={theme.cutoutSrc}
            alt={theme.featuredLabel}
            data-inteiro
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="vw-coll-accent"
            src={theme.accentSrc}
            alt=""
            aria-hidden="true"
          />
          <span className="vw-coll-pedestal-tag">
            <small>Featured in this edit</small>
            <strong>{theme.featuredLabel}</strong>
          </span>
        </Link>
      </div>

      <nav className="vw-coll-edits" aria-label="Valentine edits">
        <div>
          {VALENTINE_EDIT_LINKS.map(([label, href]) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </section>
  );
}

export function ValentineCollectionBand() {
  const top = discountTiers.at(-1)!;
  return (
    <div className={`vw-coll-band ${holidayFontClass}`} aria-label="Valentine's Day shopping perks">
      <Link href="/gift-cards" className="vw-band-card is-crimson">
        <small>Immediate delivery · Even on Feb 14</small>
        <strong>The AMB Valentine E-Gift Card</strong>
        <span>From $25 to $500, delivered straight to her inbox in minutes with your personal note.</span>
        <em>Send an E-Gift Card →</em>
      </Link>
      <Link href="/valentine" className="vw-band-card is-wine">
        <small>Applied automatically at checkout</small>
        <strong>Spend &amp; Save up to {top.percent}% Off</strong>
        <span>{discountTiers[0].percent}% from ${discountTiers[0].threshold} up to {top.percent}% from ${top.threshold} — pair her dress, bag &amp; heels with zero codes.</span>
        <em>Explore the Valentine Edit →</em>
      </Link>
      <Link href="/fit-finder" className="vw-band-card is-blush">
        <small>20-second size confidence</small>
        <strong>Find Her Best AMB Size</strong>
        <span>Fit Studio matches her exact silhouette in 20 seconds, backed by easy 30-day returns.</span>
        <em>Open Fit Studio →</em>
      </Link>
    </div>
  );
}

export function ValentineCollectionExplore() {
  const cards = [
    {
      href: "/valentine/crimson-edit",
      image: "/products/double-breasted-blazer-midi-dress-red/front.webp",
      eyebrow: "MOOD 01 · CANDLELIGHT",
      title: "Crimson Tailoring",
      note: "Sculpted red blazer midis & scarlet leather",
    },
    {
      href: "/valentine/blush-rose",
      image: "/products/v-neck-gathered-sleeve-sweater-midi-dress-pink/front.webp",
      eyebrow: "MOOD 02 · WINTER ROMANCE",
      title: "Blush & Rose Knits",
      note: "Soft bishop-sleeve midis & quilted pink bags",
    },
    {
      href: "/valentine/midnight-velvet",
      image: "/products/veradis-belted-ribbed-turtleneck-dress-wine/front-reviewed.webp",
      eyebrow: "MOOD 03 · AFTER DARK",
      title: "Wine & Bordeaux",
      note: "Belted rib-knit turtlenecks & bordeaux coats",
    },
  ];
  return (
    <section className={`vw-coll-explore shell ${holidayFontClass}`} aria-label="Explore Valentine moods">
      <div className="vw-coll-explore-head">
        <div>
          <p>CURATED FOR FEBRUARY 14</p>
          <h2>Explore by Valentine Mood</h2>
        </div>
        <Link href="/valentine">View complete Valentine edit →</Link>
      </div>
      <div className="vw-coll-explore-grid">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="vw-coll-explore-card">
            <span className="vw-coll-explore-media">
              <Image src={card.image} alt={card.title} fill sizes="(max-width: 760px) 100vw, 33vw" />
            </span>
            <span className="vw-coll-explore-body">
              <small>{card.eyebrow}</small>
              <strong>{card.title}</strong>
              <span>{card.note}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
