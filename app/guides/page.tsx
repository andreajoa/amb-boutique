import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Header } from "../components";
import { SITE_URL } from "../site";
import { shipToPages } from "../ship-to/data";
import { guides } from "./data";
import { guideProducts } from "./select";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Style Guides: What to Wear, Fabrics & Fit",
  description: "AMB BOUTIQUE style guides for wedding guests, Christmas and New Year’s Eve parties, summer holidays, formalwear, bags and heels — with delivery to the US, Canada, UK, Australia and New Zealand.",
  alternates: { canonical: "/guides" },
  robots: { index: true, follow: true },
};

export default function GuidesIndex() {
  const cards = guides.map((guide) => ({ guide, count: guideProducts(guide, 0).total })).filter((item) => item.count > 0);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/guides#page`,
    name: "AMB BOUTIQUE Style Guides",
    url: `${SITE_URL}/guides`,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: cards.map(({ guide }, index) => ({ "@type": "ListItem", position: index + 1, url: `${SITE_URL}/guides/${guide.slug}`, name: guide.title })),
    },
  };

  return <main>
    <Header/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}/>
    <section className="info-hero"><p>THE AMB STYLE DESK</p><h1>Style Guides</h1><span>Straight answers on what to wear, with the pieces in stock right now.</span></section>
    <div className="guide-page shell">
      <ul className="guide-index">{cards.map(({ guide, count }) => <li key={guide.slug}><Link href={`/guides/${guide.slug}`}><span>{guide.eyebrow}</span><strong>{guide.title}</strong><small>{guide.description}</small><em>{count} pieces</em></Link></li>)}</ul>
      <section className="guide-related" aria-labelledby="ship-to-title">
        <h2 id="ship-to-title">Delivery by country</h2>
        <ul>{shipToPages.map((page) => <li key={page.slug}><Link href={`/ship-to/${page.slug}`}><span>SHIP TO</span>{page.country}</Link></li>)}</ul>
      </section>
    </div>
    <Footer/>
  </main>;
}
