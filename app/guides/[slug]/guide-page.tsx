// Guia compartilhado pela loja dos EUA e pelas lojas por país (/uk/guides/...).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header, ProductCard } from "../../components";
import { toCollectionProducts } from "../../collections/collection-products";
import { markets } from "../../commerce";
import { SITE_URL } from "../../site";
import type { MarketCode } from "../../commerce";
import { localizedPath, pageAlternates } from "../../market-path";
import { findGuide, guides } from "../data";
import { deliveryRows, formatReviewed, guideProducts } from "../select";
import { DeliveryTable } from "../delivery-table";


export function guideStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function guideMetadata({ params }: { params: Promise<{ slug: string }> }, market: MarketCode = "US"): Promise<Metadata> {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) return {};
  const { items } = guideProducts(guide, 1);
  const image = items[0]?.images?.[0] || "/images/hero-01.webp";
  return {
    title: guide.metaTitle,
    description: guide.description,
    alternates: pageAlternates(`/guides/${guide.slug}`, market),
    robots: { index: true, follow: true },
    openGraph: { type: "article", title: `${guide.metaTitle} | AMB BOUTIQUE`, description: guide.description, url: localizedPath(`/guides/${guide.slug}`, market), images: [{ url: image, alt: guide.title }] },
    twitter: { card: "summary_large_image", title: `${guide.metaTitle} | AMB BOUTIQUE`, description: guide.description, images: [image] },
  };
}

export async function renderGuidePage({ params }: { params: Promise<{ slug: string }> }, market: MarketCode = "US") {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) notFound();
  const { total, items } = guideProducts(guide);
  if (!items.length) notFound();

  const pageUrl = `${SITE_URL}${localizedPath(`/guides/${guide.slug}`, market)}`;
  const rows = deliveryRows();
  const related = guide.related.map(findGuide).filter((item) => item !== undefined);
  const marketNames = guide.markets.map((code) => markets[code].country);

  const graph = [
    {
      "@type": "Article",
      "@id": `${pageUrl}#article`,
      headline: guide.title,
      description: guide.description,
      url: pageUrl,
      inLanguage: "en",
      datePublished: guide.reviewed,
      dateModified: guide.reviewed,
      author: { "@type": "Organization", name: "AMB BOUTIQUE Style Desk", url: `${SITE_URL}/about` },
      publisher: { "@id": `${SITE_URL}/#store` },
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: guide.title,
      spatialCoverage: marketNames.map((name) => ({ "@type": "Country", name })),
      image: items.slice(0, 3).map((product) => product.images?.[0]).filter(Boolean).map((image) => (image!.startsWith("http") ? image : `${SITE_URL}${image}`)),
      mainEntity: { "@id": `${pageUrl}#products` },
    },
    {
      "@type": "ItemList",
      "@id": `${pageUrl}#products`,
      name: `${guide.title} at AMB BOUTIQUE`,
      numberOfItems: items.length,
      itemListElement: items.map((product, index) => ({ "@type": "ListItem", position: index + 1, url: `${SITE_URL}${localizedPath(`/products/${product.slug}`, market)}`, name: product.name })),
    },
    {
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      mainEntity: guide.faqs.map((faq) => ({ "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a } })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Style Guides", item: `${SITE_URL}/guides` },
        { "@type": "ListItem", position: 3, name: guide.title, item: pageUrl },
      ],
    },
  ];

  return <main>
    <Header/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }) }}/>
    <article className="guide-page shell">
      <nav className="guide-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/guides">Style Guides</Link><span aria-hidden="true">/</span><span>{guide.title}</span></nav>
      <header className="guide-head">
        <p className="eyebrow">{guide.eyebrow}</p>
        <h1>{guide.title}</h1>
        <p className="guide-meta">By the AMB BOUTIQUE Style Desk · Reviewed <time dateTime={guide.reviewed}>{formatReviewed(guide.reviewed)}</time> · {total} {total === 1 ? "piece" : "pieces"} in stock</p>
      </header>
      <section className="guide-answer" aria-labelledby="guide-answer-title">
        <h2 id="guide-answer-title">The short answer</h2>
        <p>{guide.answer}</p>
      </section>
      <section className="guide-tips" aria-labelledby="guide-tips-title">
        <h2 id="guide-tips-title">How to choose</h2>
        <div>{guide.tips.map((tip) => <div key={tip.heading}><h3>{tip.heading}</h3><p>{tip.body}</p></div>)}</div>
      </section>
    </article>
    <section className="collection-shell shell guide-products" aria-labelledby="guide-products-title">
      <div className="collection-toolbar"><h2 id="guide-products-title">Shop the guide</h2><p><strong>{items.length}</strong> of {total} {total === 1 ? "piece" : "pieces"}</p></div>
      <div className="product-grid">{toCollectionProducts(items).map((product) => <ProductCard product={product} key={product.slug}/>)}</div>
    </section>
    <div className="guide-page shell">
      <section className="guide-faq" aria-labelledby="guide-faq-title">
        <h2 id="guide-faq-title">Questions we get asked</h2>
        {guide.faqs.map((faq) => <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
      </section>
      <section className="guide-delivery" aria-labelledby="guide-delivery-title">
        <h2 id="guide-delivery-title">Delivery to the US, Canada, UK, Australia and New Zealand</h2>
        <p>Every piece in this guide ships with tracking. Prices can be shown and paid in USD, CAD, GBP, AUD or NZD, and all orders have 30-day returns. Estimates below come from our <Link href="/shipping">shipping policy</Link>.</p>
        <DeliveryTable rows={rows}/>
      </section>
      {related.length > 0 && <section className="guide-related" aria-labelledby="guide-related-title">
        <h2 id="guide-related-title">Related guides</h2>
        <ul>{related.map((item) => <li key={item!.slug}><Link href={`/guides/${item!.slug}`}><span>{item!.eyebrow}</span>{item!.title}</Link></li>)}</ul>
      </section>}
    </div>
    <Footer/>
  </main>;
}
