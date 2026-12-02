"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { holidayWindowActive } from "../holiday/window";
import "./holiday-menu.css";

// Servidor e navegador conferem a data real. As páginas se regeneram a cada hora (revalidate), e uma página
// gerada antes de 02/01/2027 e aberta depois é corrigida no navegador na hora: o layout atual volta sem novo deploy.
const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
};
export function useHolidayWindow() {
  return useSyncExternalStore(subscribe, () => holidayWindowActive(), () => holidayWindowActive());
}

type Tile = { href: string; image?: string; title: string; note: string; contain?: boolean; giftCard?: boolean };
type Mega = { label: string; href: string; highlight?: boolean; columns: Array<{ title: string; links: Array<[string, string]> }>; tiles: Tile[] };

const P = "/products";
const B = "/editorial/bags/products";

export const holidayMenus: Mega[] = [
  {
    label: "Holiday Shop", href: "/holiday", highlight: true,
    columns: [
      { title: "Shop the season", links: [["The Holiday Edit", "/holiday"], ["Velvet", "/holiday/velvet"], ["Sequins", "/holiday/sequins"], ["Satin", "/holiday/satin"], ["Party Dresses", "/holiday/party-dresses"], ["Office Party", "/holiday/office-party"]] },
      { title: "Gift guide", links: [["Gifts Under $50", "/holiday/gifts-under-50"], ["Gifts Under $100", "/holiday/gifts-under-100"], ["Gifts $100 & Up", "/holiday/gifts-100-and-up"], ["Gifts She'll Keep", "/holiday/gifts-for-her"], ["E-Gift Cards", "/gift-cards"]] },
    ],
    tiles: [
      { href: "/holiday/velvet", image: `${P}/evelisse-cowl-neck-velvet-mini-dress-emerald-style-07/front-20261026.webp`, title: "Velvet season", note: "Emerald, burgundy, plum" },
      { href: "/holiday/sequins", image: `${P}/auralie-open-back-sequin-mini-dress-smoked-bronze/front.webp`, title: "Sequins for midnight", note: "New Year's Eve" },
      { href: "/holiday/gifts-for-her", image: `${B}/amalfi-dumpling-bag-large-burgundy/01.webp`, title: "Gifts she'll keep", note: "Bags & heels", contain: true },
      { href: "/gift-cards", title: "E-gift cards", note: "Arrives in minutes", giftCard: true },
    ],
  },
  {
    label: "Dresses", href: "/collections/dresses",
    columns: [
      { title: "Dresses", links: [["All Dresses", "/collections/dresses"], ["Party Dresses", "/holiday/party-dresses"], ["Velvet", "/holiday/velvet"], ["Satin", "/holiday/satin"], ["Sequins & Gowns", "/holiday/sequins"]] },
      { title: "More to wear", links: [["New In", "/collections/new-in"], ["Tops & Blouses", "/collections/tops-blouses"], ["Matching Sets", "/collections/sets"], ["Skirts", "/collections/skirts"], ["Fit Studio", "/fit-finder"]] },
    ],
    tiles: [
      { href: "/products/evelisse-cowl-neck-velvet-mini-dress-burgundy-style-23", image: `${P}/evelisse-cowl-neck-velvet-mini-dress-burgundy-style-23/front-20261026.webp`, title: "Evelisse velvet", note: "Cowl neck mini" },
      { href: "/holiday/satin", image: `${P}/emerald-satin-maxi-dress/front-20261025.webp`, title: "Satin maxis", note: "Liquid and easy" },
      { href: "/products/celianne-lace-trim-sequin-slip-mini-dress-garnet-rose", image: `${P}/celianne-lace-trim-sequin-slip-mini-dress-garnet-rose/front.webp`, title: "Celianne sequin slip", note: "Lace trim" },
      { href: "/products/fio-dourado-swing-midi-dress", image: `${P}/fio-dourado-swing-midi-dress/front-20261026.webp`, title: "Fio Dourado midi", note: "Black and gold" },
    ],
  },
  {
    label: "Bags", href: "/collections/bags",
    columns: [
      { title: "Bags", links: [["All Bags", "/collections/bags"], ["Gifts She'll Keep", "/holiday/gifts-for-her"], ["Gifts $100 & Up", "/holiday/gifts-100-and-up"]] },
      { title: "Shoes", links: [["All Shoes", "/collections/shoes"], ["Heels", "/collections/heels"], ["Shoe Size Guide", "/size-guide#shoes"]] },
    ],
    tiles: [
      { href: "/products/amalfi-dumpling-bag-large-burgundy", image: `${B}/amalfi-dumpling-bag-large-burgundy/01.webp`, title: "Amalfi, burgundy", note: "Large dumpling bag", contain: true },
      { href: "/products/amalfi-dumpling-bag-small-black", image: `${B}/amalfi-dumpling-bag-small-black/01.webp`, title: "Amalfi, black", note: "Small dumpling bag", contain: true },
      { href: "/products/amalfi-dumpling-bag-large-latte", image: `${B}/amalfi-dumpling-bag-large-latte/01.webp`, title: "Amalfi, latte", note: "Large dumpling bag", contain: true },
      { href: "/products/amalfi-dumpling-bag-small-canvas", image: `${P}/amalfi-dumpling-bag-small-canvas/front.webp`, title: "Amalfi, canvas", note: "Brown trim", contain: true },
    ],
  },
];

function TileView({ tile, sizes }: { tile: Tile; sizes: string }) {
  return <Link className="hw-tile" href={tile.href}>
    <span className={`hw-tile-im${tile.contain ? " contain" : ""}${tile.giftCard ? " gift" : ""}`}>
      {tile.image ? <Image src={tile.image} alt="" fill sizes={sizes} /> : <span className="hw-mini-card" aria-hidden="true"><span>AMB</span><b>$25–$500</b><small>E-gift card</small></span>}
    </span>
    <strong>{tile.title}</strong><small>{tile.note}</small>
  </Link>;
}

export function HolidayDesktopNav() {
  return <nav className="desktop-nav hw-nav" aria-label="Main navigation">
    <Link href="/">Home</Link>
    {holidayMenus.map((menu) => <div className={`hw-nav-item${menu.highlight ? " hl" : ""}`} key={menu.label}>
      <Link href={menu.href} className={menu.highlight ? "sale-nav" : undefined}>{menu.label}</Link>
      <div className="hw-mega" aria-label={`${menu.label} menu`}>
        <div className="hw-mega-inner shell">
          {menu.columns.map((column) => <div key={column.title}><h4>{column.title}</h4><ul>{column.links.map(([label, href]) => <li key={href + label}><Link href={href}>{label}</Link></li>)}</ul></div>)}
          <div className="hw-tiles">{menu.tiles.map((tile) => <TileView key={tile.title} tile={tile} sizes="200px" />)}</div>
        </div>
      </div>
    </div>)}
    <Link href="/collections/new-in">New In</Link>
    <Link href="/collections/tops-blouses">Tops & Blouses</Link>
    <Link href="/gift-cards">Gift Cards</Link>
    <Link className="sale-nav" href="/sale">Sale</Link>
    <Link href="/fit-finder">Fit Studio</Link>
  </nav>;
}

/** Topo do menu do celular durante a temporada: fotos grandes antes da lista. */
export function HolidayMobileTiles() {
  const tiles = holidayMenus[0].tiles;
  return <div className="hw-mobile-tiles">
    <p>The Holiday Shop</p>
    <div className="hw-tiles">{tiles.map((tile) => <TileView key={tile.title} tile={tile} sizes="45vw" />)}</div>
  </div>;
}
