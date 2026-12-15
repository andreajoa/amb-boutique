"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { discountTiers, US_FREE_SHIPPING_THRESHOLD_USD } from "../commerce";
import { useHolidayWindow } from "./holiday-menu";
import { holidayFontClass } from "./fonts";
import { useValentineWindow } from "../valentine-window/valentine-context";
import { ValentineCollectionBand, ValentineCollectionExplore, ValentineCollectionHero } from "../valentine-window/valentine-menu";

const EDIT_LINKS: Array<[string, string]> = [
  ["The Holiday Edit", "/holiday"],
  ["Velvet", "/holiday/velvet"],
  ["Sequins", "/holiday/sequins"],
  ["Satin", "/holiday/satin"],
  ["Party Dresses", "/holiday/party-dresses"],
  ["Office Party", "/holiday/office-party"],
  ["Gifts Under $50", "/holiday/gifts-under-50"],
  ["Gifts Under $100", "/holiday/gifts-under-100"],
  ["Gifts She'll Keep", "/holiday/gifts-for-her"],
  ["E-Gift Cards", "/gift-cards"],
];

/**
 * Cabeçalho das coleções. Até 01/01/2027 usa o visual de fim de ano (verde-noite, luzinhas, atalhos das edições,
 * Spend & Save e gift card); em 02/01 volta sozinho ao cabeçalho atual, que segue intacto aqui embaixo.
 */
export function CollectionHero({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  const valentineWindow = useValentineWindow();
  const holidayWindow = useHolidayWindow() && !valentineWindow;
  const pathname = usePathname();
  if (valentineWindow) return <ValentineCollectionHero eyebrow={eyebrow} title={title} subtitle={subtitle} />;
  if (!holidayWindow) return <section className="collection-hero"><div><p>{eyebrow}</p><h1>{title}</h1><span>{subtitle}</span></div></section>;
  const top = discountTiers.at(-1)!;
  return <section className={`hw-coll-hero ${holidayFontClass}`} aria-label={title}>
    <div className="hw-coll-lights" aria-hidden="true">
      <svg viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 6 Q150 56 300 6 T600 6 T900 6 T1200 6"/>{Array.from({ length: 28 }, (_, i) => { const x = 22 + i * 42; const t = (x % 300) / 300; return <circle key={x} cx={x} cy={8 + Math.sin(Math.PI * t) * 36} r="3.2"/>; })}</svg>
    </div>
    <div className="hw-coll-inner">
      <p className="hw-coll-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {subtitle && <p className="hw-coll-sub">{subtitle}</p>}
      <ul className="hw-coll-perks">
        <li>Spend &amp; Save up to {top.percent}% off</li>
        <li>Free US delivery over ${US_FREE_SHIPPING_THRESHOLD_USD}</li>
        <li><Link href="/gift-cards">E-gift cards in minutes</Link></li>
      </ul>
    </div>
    <nav className="hw-coll-edits" aria-label="Holiday edits">
      <div>{EDIT_LINKS.map(([label, href]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}</div>
    </nav>
  </section>;
}

/** Faixa de promos reais no fim das coleções (Holiday até 01/01/2027; Valentine de 02/01 a 14/02/2027). */
export function HolidayCollectionBand() {
  const valentineWindow = useValentineWindow();
  const holidayWindow = useHolidayWindow() && !valentineWindow;
  if (valentineWindow) return <ValentineCollectionBand />;
  if (!holidayWindow) return null;
  return <div className="hw-coll-band shell">
    <Link href="/gift-cards"><small>Last-minute gifting</small><strong>The AMB e-gift card</strong><span>From $25, delivered by email in minutes with your note.</span><em>Send a gift card</em></Link>
    <Link href="/holiday"><small>Spend &amp; Save</small><strong>Up to 25% off</strong><span>5% from $100 up to 25% from $500, applied automatically at checkout.</span><em>Shop the holiday edit</em></Link>
  </div>;
}

/** Vitrine dos 3 moods de Valentine's Day no rodapé das coleções de categoria (ativa apenas na janela Valentine). */
export function SeasonalCollectionExplore() {
  const valentineWindow = useValentineWindow();
  if (!valentineWindow) return null;
  return <ValentineCollectionExplore />;
}
