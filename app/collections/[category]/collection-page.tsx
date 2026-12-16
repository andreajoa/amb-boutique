// Coleção compartilhada pela loja dos EUA e pelas lojas por país (/uk/collections/...).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryPages, products } from "../../data";
import { CollectionsClient } from "../collections-client";
import { toCollectionProducts } from "../collection-products";

// Layout de fim de ano até 01/01/2027: regenera de hora em hora para a troca de layout acontecer sozinha.

import { SITE_URL as siteUrl } from "../../site";
import type { MarketCode } from "../../commerce";
import { localizedPath, pageAlternates } from "../../market-path";
import Link from "next/link";
import { discountTiers, formatMarketPrice, markets, US_FREE_SHIPPING_THRESHOLD_USD } from "../../commerce";
import { guides } from "../../guides/data";
import { deliveryRows } from "../../guides/select";
import { productPrice } from "../../product-pricing";

export function collectionStaticParams() {
  return categoryPages.map((category) => ({ category: category.slug }));
}

export async function collectionMetadata({ params }: { params: Promise<{ category: string }> }, market: MarketCode = "US"): Promise<Metadata> {
  const { category } = await params;
  const item = categoryPages.find((entry) => entry.slug === category);
  if (!item) return {};

  const firstImage = products.find((product) => product.category === item.name && (!item.subcategory || product.subcategory === item.subcategory))?.images?.[0] || "/images/hero-01.webp";
  const currency = markets[market].currency;
  const country = markets[market].country;
  const localizedTitle = market === "US" ? item.metaTitle : `${item.title.replace(/^Women’s /, "")} (${currency})`;
  const localizedDesc =
    market === "US"
      ? item.description
      : `${item.description} Browse in ${currency} with tracked delivery to ${market === "UK" ? "the UK" : country} and 30-day returns.`;
  const baseAlternates = pageAlternates(`/collections/${item.slug}`, market);

  return {
    title: localizedTitle,
    description: localizedDesc,
    alternates: {
      ...baseAlternates,
      types: { "text/markdown": `${siteUrl}/llms/markets/${market.toLowerCase()}` },
    },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title: `${localizedTitle} | AMB BOUTIQUE`,
      description: localizedDesc,
      url: baseAlternates.canonical,
      locale: markets[market].locale.replace("-", "_"),
      images: [{ url: firstImage, alt: `${item.title} at AMB BOUTIQUE` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${localizedTitle} | AMB BOUTIQUE`,
      description: localizedDesc,
      images: [firstImage],
    },
  };
}

export async function renderCollectionPage({ params }: { params: Promise<{ category: string }> }, market: MarketCode = "US") {
  const { category } = await params;
  const entry = categoryPages.find((item) => item.slug === category);
  if (!entry) notFound();

  const selected = products.filter(
    (product) =>
      product.category === entry.name &&
      (!entry.subcategory || product.subcategory === entry.subcategory) &&
      (market === "US" || !product.shipsToUsOnly),
  );
  const pageUrl = `${siteUrl}${localizedPath(`/collections/${entry.slug}`, market)}`;

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#collection`,
    name: entry.title,
    description: entry.description,
    url: pageUrl,
    inLanguage: "en",
    isPartOf: { "@id": `${siteUrl}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: selected.length,
      itemListElement: selected.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${siteUrl}${localizedPath(`/products/${product.slug}`, market)}`,
        name: product.name,
      })),
    },
  };

  // Guias de cauda longa que mais casam com as peças da coleção (links internos + GEO).
  const collectionGuides = guides
    .map((guide, order) => ({ guide, order, hits: selected.filter((product) => guide.match(product)).length, local: guide.markets.includes(market) }))
    .filter((row) => row.hits > 0)
    .sort((a, b) => Number(b.local) - Number(a.local) || b.hits - a.hits || a.order - b.order)
    .slice(0, 6)
    .map((row) => row.guide);
  const prices = selected.flatMap((product) => {
    try { const price = productPrice(product); return price > 0 ? [price] : []; } catch { return product.price > 0 ? [product.price] : []; }
  });
  const delivery = deliveryRows().find((row) => row.code === market)!;
  const country = markets[market].country;
  const lowerTitle = entry.title.replace(/^Women’s /, "women’s ").toLowerCase();
  const faqs = [
    ...(prices.length ? [{
      q: `How much do AMB BOUTIQUE ${lowerTitle} cost?`,
      a: `This collection has ${selected.length} ${selected.length === 1 ? "piece" : "pieces"}, priced from ${formatMarketPrice(Math.min(...prices), market)} to ${formatMarketPrice(Math.max(...prices), market)} in ${markets[market].currency}.`,
    }] : []),
    {
      q: `How long does delivery to ${country} take?`,
      a: `${delivery.days}. Delivery cost: ${delivery.from}. ${delivery.note}. Estimates, not guarantees; each product page shows the estimate for that piece.`,
    },
    {
      q: "What is the return policy?",
      a: "You may request a return within 30 days after delivery for unworn, unwashed items with original tags and packaging, after authorization by email to info@ambboutique.online. Unless the item arrived defective or incorrect, original delivery charges and return postage are not refundable.",
    },
    {
      q: `How do I find my size in ${lowerTitle}?`,
      a: entry.name === "Shoes"
        ? "Shoes are listed in EU sizes. Use the AMB BOUTIQUE size guide to convert from US, UK or AU sizes before ordering."
        : "Each product page lists the sizes available for that piece. Compare your bust, waist and hip measurements with the AMB BOUTIQUE size guide before ordering.",
    },
  ];
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a } })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}${market === "US" ? "" : localizedPath("/", market)}` },
      { "@type": "ListItem", position: 2, name: "Collections", item: `${siteUrl}${localizedPath("/collections", market)}` },
      { "@type": "ListItem", position: 3, name: entry.title, item: pageUrl },
    ],
  };

  const topTier = discountTiers.at(-1)!;
  const minPriceText = prices.length ? formatMarketPrice(Math.min(...prices), market) : "";
  const maxPriceText = prices.length ? formatMarketPrice(Math.max(...prices), market) : "";
  const citableAnswer = `${entry.title} at AMB BOUTIQUE curates ${selected.length} ${selected.length === 1 ? "piece" : "pieces"}${prices.length ? ` priced from ${minPriceText} to ${maxPriceText} ${markets[market].currency}` : ""}. ${entry.description} Eligible pieces qualify for automatic Spend & Save discounts (5% to ${topTier.percent}% off at checkout), tracked delivery to ${country} (${delivery.days}${market === "US" ? `, complimentary from $${US_FREE_SHIPPING_THRESHOLD_USD} USD` : ""}) and 30-day return requests.`;

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: `${entry.title} | AMB BOUTIQUE`,
    description: citableAnswer,
    inLanguage: markets[market].locale,
    isPartOf: { "@id": `${siteUrl}/#website` },
    about: { "@id": `${siteUrl}/#store` },
    mainEntity: { "@id": `${pageUrl}#collection` },
    breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
    hasPart: [{ "@id": `${pageUrl}#faq` }],
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", ".answer", ".key-facts"],
    },
  };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}/>
    <CollectionsClient
      products={toCollectionProducts(selected)}
      title={entry.title}
      subtitle={entry.description}
      hideCategoryTabs
      seoFooter={
        <CategorySeoSection
          title={entry.title}
          lowerTitle={lowerTitle}
          count={selected.length}
          hasPrices={prices.length > 0}
          currency={markets[market].currency}
          minPriceText={minPriceText}
          maxPriceText={maxPriceText}
          topPercent={topTier.percent}
          topThreshold={topTier.threshold}
          country={country}
          deliveryDays={delivery.days}
          deliveryFrom={delivery.from}
          deliveryHref={delivery.href}
          citableAnswer={citableAnswer}
          faqs={faqs}
          guidesList={collectionGuides.map((g) => ({
            slug: g.slug,
            eyebrow: g.eyebrow,
            title: g.title,
            href: localizedPath(`/guides/${g.slug}`, market),
          }))}
        />
      }
    />
  </>;
}

function CategorySeoSection({
  title,
  lowerTitle,
  count,
  hasPrices,
  currency,
  minPriceText,
  maxPriceText,
  topPercent,
  topThreshold,
  country,
  deliveryDays,
  deliveryFrom,
  deliveryHref,
  citableAnswer,
  faqs,
  guidesList,
}: {
  title: string;
  lowerTitle: string;
  count: number;
  hasPrices: boolean;
  currency: string;
  minPriceText: string;
  maxPriceText: string;
  topPercent: number;
  topThreshold: number;
  country: string;
  deliveryDays: string;
  deliveryFrom: string;
  deliveryHref: string;
  citableAnswer: string;
  faqs: Array<{ q: string; a: string }>;
  guidesList: Array<{ slug: string; eyebrow: string; title: string; href: string }>;
}) {
  return (
    <section className="product-answers shell" aria-labelledby="collection-answers-title">
      <div className="product-answers-spec">
        <p className="eyebrow">AT A GLANCE · {title.toUpperCase()}</p>
        <p className="answer product-answer-summary">{citableAnswer}</p>
        <dl className="key-facts product-key-facts">
          <div><dt>Pieces in Edit</dt><dd>{count} curated {lowerTitle}</dd></div>
          {hasPrices && <div><dt>Price Range ({currency})</dt><dd>{minPriceText} – {maxPriceText} {currency}</dd></div>}
          <div><dt>Spend &amp; Save</dt><dd>Automatic 5% off $100+ up to {topPercent}% off ${topThreshold}+ USD equivalent</dd></div>
          <div><dt>Delivery ({country})</dt><dd>{deliveryDays} · {deliveryFrom}</dd></div>
          <div><dt>Sizing &amp; Returns</dt><dd><Link href="/fit-finder">20-Second Fit Studio</Link> · <Link href="/returns">30-day returns</Link></dd></div>
        </dl>
      </div>
      <div className="product-answers-faq">
        <h2 id="collection-answers-title">{title}: questions</h2>
        {faqs.map((faq) => <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
        <p className="product-answers-links"><Link href="/size-guide">Size guide</Link> · <Link href={deliveryHref}>Delivery to {country}</Link> · <Link href="/returns">Returns</Link></p>
      </div>
      {guidesList.length > 0 && <nav className="product-answers-guides" aria-label={`Style guides for ${lowerTitle}`}>
        <h2>Style guides</h2>
        <ul>{guidesList.map((guide) => <li key={guide.slug}><Link href={guide.href}><span>{guide.eyebrow}</span><strong>{guide.title}</strong></Link></li>)}</ul>
      </nav>}
    </section>
  );
}
