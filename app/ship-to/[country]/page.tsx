import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "../../components";
import { deliveryWindows, formatMarketPrice, getShippingQuotes, markets, US_FREE_SHIPPING_THRESHOLD_USD } from "../../commerce";
import { categoryPages } from "../../data";
import { findGuide } from "../../guides/data";
import { DeliveryTable } from "../../guides/delivery-table";
import { deliveryRows, formatReviewed } from "../../guides/select";
import { localizedPath } from "../../market-path";
import { HANDLING_DAYS, isoCountry, merchantReturnPolicy } from "../../seo-policies";
import { SITE_URL } from "../../site";
import { findShipToPage, shipToPages } from "../data";

export const revalidate = 3600;
const REVIEWED = "2026-12-15";
const weightBands = [{ oz: 8, label: "A top, skirt or light dress (up to 8 oz)" }, { oz: 16, label: "Most dresses and rompers (up to 1 lb)" }, { oz: 32, label: "A gown, set or two pieces (up to 2 lb)" }, { oz: 48, label: "Three to four pieces (up to 3 lb)" }];

export function generateStaticParams() {
  return shipToPages.map((page) => ({ country: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ country: string }> }): Promise<Metadata> {
  const { country } = await params;
  const page = findShipToPage(country);
  if (!page) return {};
  return {
    title: page.metaTitle,
    description: page.description,
    alternates: {
      canonical: `/ship-to/${page.slug}`,
      types: { "text/markdown": `${SITE_URL}/llms/markets/${page.code.toLowerCase()}` },
    },
    robots: { index: true, follow: true },
    openGraph: { type: "website", title: `${page.metaTitle} | AMB BOUTIQUE`, description: page.description, url: `/ship-to/${page.slug}`, locale: markets[page.code].locale.replace("-", "_") },
  };
}

export default async function ShipToPage({ params }: { params: Promise<{ country: string }> }) {
  const { country } = await params;
  const page = findShipToPage(country);
  if (!page) notFound();
  const market = markets[page.code];
  const window = deliveryWindows[page.code];
  const pageUrl = `${SITE_URL}/ship-to/${page.slug}`;
  const guides = page.guideSlugs.map(findGuide).filter((guide) => guide !== undefined);
  const rates = weightBands.map((band) => ({ ...band, usd: getShippingQuotes(page.code, 0, band.oz)[0].amountUsd }));
  const faqs = [
    { q: `Does AMB BOUTIQUE ship to ${page.country}?`, a: `Yes. Orders to ${page.country} ship with tracking and usually arrive about ${window.min}–${window.max} business days after dispatch; most orders are prepared within ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days.` },
    { q: `Can I pay in ${market.currency}?`, a: `Yes. Choose ${market.currency} in the currency menu and checkout charges in ${market.currency}. Cards and Apple Pay are accepted where available.` },
    { q: `How much is delivery to ${page.country}?`, a: page.code === "US" ? `Standard US delivery is complimentary on orders of ${formatMarketPrice(US_FREE_SHIPPING_THRESHOLD_USD, "US")} or more; below that it starts at ${formatMarketPrice(rates[0].usd, "US")} depending on parcel weight.` : `Tracked delivery starts at about ${formatMarketPrice(rates[0].usd, page.code)} for a light parcel and is calculated by packed weight at checkout, before you pay.` },
    { q: "What is the return policy?", a: "You can request a return within 30 days of delivery for unworn items with tags. Return postage is paid by the customer unless the item arrived defective or incorrect. Full details are on the returns page." },
    { q: `Will I pay import duties in ${page.country}?`, a: page.dutiesNote },
  ];

  const graph = [
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#page`,
      name: page.title,
      description: page.description,
      url: pageUrl,
      inLanguage: market.locale,
      dateModified: REVIEWED,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#store` },
      spatialCoverage: { "@type": "Country", name: page.country },
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", ".answer", ".key-facts"],
      },
    },
    {
      "@type": "OnlineStore",
      "@id": `${SITE_URL}/#store`,
      name: "AMB BOUTIQUE",
      url: SITE_URL,
      hasMerchantReturnPolicy: merchantReturnPolicy,
      hasShippingService: {
        "@type": "ShippingService",
        name: `Tracked delivery to ${page.country}`,
        shippingConditions: {
          "@type": "ShippingConditions",
          shippingDestination: { "@type": "DefinedRegion", addressCountry: isoCountry[page.code] },
          shippingRate: { "@type": "MonetaryAmount", minValue: rates[0].usd.toFixed(2), maxValue: rates.at(-1)!.usd.toFixed(2), currency: "USD" },
          transitTime: { "@type": "ServicePeriod", duration: { "@type": "QuantitativeValue", minValue: window.min, maxValue: window.max, unitCode: "DAY" } },
        },
      },
    },
    { "@type": "FAQPage", "@id": `${pageUrl}#faq`, mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a } })) },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Shipping", item: `${SITE_URL}/shipping` },
        { "@type": "ListItem", position: 3, name: page.country, item: pageUrl },
      ],
    },
  ];

  return <main>
    <Header/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }) }}/>
    <article className="guide-page shell">
      <nav className="guide-crumbs" aria-label="Breadcrumb"><Link href={localizedPath("/", page.code)}>Home</Link><span aria-hidden="true">/</span><Link href="/shipping">Shipping</Link><span aria-hidden="true">/</span><span>{page.country}</span></nav>
      <header className="guide-head">
        <p className="eyebrow">{market.flag} DELIVERY TO {page.country.toUpperCase()}</p>
        <h1>{page.title}</h1>
        <p className="guide-meta">Prices in {market.currency} · Tracked delivery · 30-day returns · Reviewed <time dateTime={REVIEWED}>{formatReviewed(REVIEWED)}</time></p>
      </header>
      <section className="guide-answer" aria-labelledby="ship-answer-title">
        <h2 id="ship-answer-title">At a glance</h2>
        <p className="answer">{page.intro}</p>
        <ul className="guide-facts key-facts">
          <li><strong>Storefront &amp; Currency</strong><Link href={localizedPath("/", page.code)}>{page.country} Store ({market.currency})</Link>, charged in {market.currency} at checkout</li>
          <li><strong>Timing</strong>{HANDLING_DAYS.min}–{HANDLING_DAYS.max} business days to prepare, then about {window.min}–{window.max} business days in transit</li>
          <li><strong>Delivery</strong>{page.code === "US" ? `Complimentary from ${formatMarketPrice(US_FREE_SHIPPING_THRESHOLD_USD, "US")}` : `From about ${formatMarketPrice(rates[0].usd, page.code)}, by packed weight`}</li>
          <li><strong>Returns</strong>30 days from delivery (<Link href="/returns">policy</Link>)</li>
        </ul>
      </section>
      <section className="guide-tips" aria-labelledby="ship-rates-title">
        <h2 id="ship-rates-title">Delivery cost to {page.country}</h2>
        <div className="guide-table-wrap"><table className="guide-table">
          <caption>Tracked delivery by parcel weight; the exact amount is shown at checkout before payment.</caption>
          <thead><tr><th scope="col">Parcel</th><th scope="col">{market.currency}</th><th scope="col">USD</th></tr></thead>
          <tbody>{rates.map((rate) => <tr key={rate.oz}><th scope="row">{rate.label}</th><td data-label={market.currency}>{page.code === "US" ? `${formatMarketPrice(rate.usd, "US")} (free from ${formatMarketPrice(US_FREE_SHIPPING_THRESHOLD_USD, "US")})` : `≈ ${formatMarketPrice(rate.usd, page.code)}`}</td><td data-label="USD">{formatMarketPrice(rate.usd, "US")}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section className="guide-tips" aria-labelledby="ship-season-title">
        <h2 id="ship-season-title">What {page.demonym} shoppers are wearing now</h2>
        <p>{page.seasonNote}</p>
        <ul className="guide-links">{guides.map((guide) => <li key={guide!.slug}><Link href={localizedPath(`/guides/${guide!.slug}`, page.code)}>{guide!.title}</Link></li>)}</ul>
        <p className="guide-collections">Or browse in {market.currency}: {categoryPages.slice(0, 6).map((item, index) => <span key={item.slug}>{index ? " · " : ""}<Link href={localizedPath(`/collections/${item.slug}`, page.code)}>{item.title.replace("Women’s ", "")}</Link></span>)}</p>
      </section>
      <section className="guide-tips" aria-labelledby="ship-size-title">
        <h2 id="ship-size-title">Sizing for {page.country}</h2>
        <p>{page.sizeNote} <Link href="/size-guide">Shoe and size guide</Link>.</p>
      </section>
      <section className="guide-faq" aria-labelledby="ship-faq-title">
        <h2 id="ship-faq-title">Delivery questions</h2>
        {faqs.map((faq) => <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
      </section>
      <section className="guide-delivery" aria-labelledby="ship-all-title">
        <h2 id="ship-all-title">Other countries we deliver to</h2>
        <DeliveryTable rows={deliveryRows()} caption="All delivery destinations"/>
      </section>
    </article>
    <Footer/>
  </main>;
}
