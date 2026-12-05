// Coleção compartilhada pela loja dos EUA e pelas lojas por país (/uk/collections/...).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer, Header, ProductCard } from "../../components";
import { categoryPages, products } from "../../data";
import { CollectionHero, HolidayCollectionBand } from "../../holiday-window/holiday-collection-hero";

// Layout de fim de ano até 01/01/2027: regenera de hora em hora para a troca de layout acontecer sozinha.

import { SITE_URL as siteUrl } from "../../site";
import type { MarketCode } from "../../commerce";
import { localizedPath, pageAlternates } from "../../market-path";
import Link from "next/link";
import { formatMarketPrice, markets } from "../../commerce";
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

  return {
    title: item.metaTitle,
    description: item.description,
    alternates: pageAlternates(`/collections/${item.slug}`, market),
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title: `${item.metaTitle} | AMB BOUTIQUE`,
      description: item.description,
      url: localizedPath(`/collections/${item.slug}`, market),
      images: [{ url: firstImage, alt: `${item.title} at AMB BOUTIQUE` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${item.metaTitle} | AMB BOUTIQUE`,
      description: item.description,
      images: [firstImage],
    },
  };
}

export async function renderCollectionPage({ params }: { params: Promise<{ category: string }> }, market: MarketCode = "US") {
  const { category } = await params;
  const entry = categoryPages.find((item) => item.slug === category);
  if (!entry) notFound();

  const selected = products.filter((product) => product.category === entry.name && (!entry.subcategory || product.subcategory === entry.subcategory));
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
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}${market === "US" ? "" : localizedPath("/", market)}` },
      { "@type": "ListItem", position: 2, name: "Collections", item: `${siteUrl}${localizedPath("/collections", market)}` },
      { "@type": "ListItem", position: 3, name: entry.title, item: pageUrl },
    ],
  };

  return <main>
    <Header/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}/>
    <CollectionHero eyebrow="THE AMB EDIT" title={entry.title} subtitle={entry.description} />
    <section className="collection-shell shell">
      <div className="collection-toolbar"><p><strong>{selected.length}</strong> {selected.length === 1 ? "piece" : "pieces"}</p></div>
      <div className="product-grid">{selected.map((product) => <ProductCard product={product} key={product.slug}/>)}</div><HolidayCollectionBand />
    </section>
    <section className="product-answers shell" aria-labelledby="collection-answers-title">
      <div className="product-answers-faq">
        <h2 id="collection-answers-title">{entry.title}: questions</h2>
        {faqs.map((faq) => <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
        <p className="product-answers-links"><Link href="/size-guide">Size guide</Link> · <Link href={delivery.href}>Delivery to {country}</Link> · <Link href="/returns">Returns</Link></p>
      </div>
      {collectionGuides.length > 0 && <nav className="product-answers-guides" aria-label={`Style guides for ${lowerTitle}`}>
        <h2>Style guides</h2>
        <ul>{collectionGuides.map((guide) => <li key={guide.slug}><Link href={localizedPath(`/guides/${guide.slug}`, market)}><span>{guide.eyebrow}</span><strong>{guide.title}</strong></Link></li>)}</ul>
      </nav>}
    </section>
    <Footer/>
  </main>;
}
