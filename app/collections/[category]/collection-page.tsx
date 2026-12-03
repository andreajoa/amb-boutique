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

export function collectionStaticParams() {
  return categoryPages.map((category) => ({ category: category.slug }));
}

export async function collectionMetadata({ params }: { params: Promise<{ category: string }> }, market: MarketCode = "US"): Promise<Metadata> {
  const { category } = await params;
  const item = categoryPages.find((entry) => entry.slug === category);
  if (!item) return {};

  const firstImage = products.find((product) => product.category === item.name && (!item.subcategory || product.subcategory === item.subcategory))?.images?.[0] || "/images/hero-01.webp";

  return {
    title: item.title,
    description: item.description,
    alternates: pageAlternates(`/collections/${item.slug}`, market),
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title: `${item.title} | AMB BOUTIQUE`,
      description: item.description,
      url: localizedPath(`/collections/${item.slug}`, market),
      images: [{ url: firstImage, alt: `${item.title} at AMB BOUTIQUE` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${item.title} | AMB BOUTIQUE`,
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
    <CollectionHero eyebrow="THE AMB EDIT" title={entry.title} subtitle={entry.description} />
    <section className="collection-shell shell">
      <div className="collection-toolbar"><p><strong>{selected.length}</strong> {selected.length === 1 ? "piece" : "pieces"}</p></div>
      <div className="product-grid">{selected.map((product) => <ProductCard product={product} key={product.slug}/>)}</div><HolidayCollectionBand />
    </section>
    <Footer/>
  </main>;
}
