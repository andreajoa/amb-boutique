import Link from "next/link";
import { Footer, Header } from "../components";
import { deliveryWindows, markets, type MarketCode } from "../commerce";
import { localizedPath } from "../market-path";
import { shipToPages, shipToSlug } from "../ship-to/data";
import { SITE_URL } from "../site";
import { guides } from "./data";
import { guideProducts } from "./select";

export function renderGuidesIndexPage(market: MarketCode = "US") {
  const marketInfo = markets[market];
  const isSouthern = market === "AU" || market === "NZ";
  const transit = deliveryWindows[market];

  const cards = guides
    .map((guide, order) => ({
      guide,
      order,
      count: guideProducts(guide, 0).total,
      local: guide.markets.includes(market),
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => Number(b.local) - Number(a.local) || a.order - b.order);

  const pageUrl = `${SITE_URL}${localizedPath("/guides", market)}`;
  const citableAnswer = isSouthern
    ? `AMB BOUTIQUE’s ${marketInfo.country} Style Desk publishes ${cards.length} data-backed occasion and dress-code buying guides in ${marketInfo.currency} — covering summer wedding-guest dresses, Christmas Day summer outfits, race-day and winery midis, warm-weather Valentine’s date nights, linen playsuits, formal school-ball gowns, handbags and EU shoe sizing, with tracked delivery across ${marketInfo.country} (${transit.min}–${transit.max} business days).`
    : `AMB BOUTIQUE’s Style Desk publishes ${cards.length} data-backed occasion and dress-code buying guides${market === "US" ? "" : ` priced in ${marketInfo.currency} for ${marketInfo.country}`} — covering winter wedding-guest dresses, Christmas and New Year’s Eve parties, Valentine’s Day date night, double-breasted blazer midis, sweater dresses, belted coats, handbags, heels and extended sizing up to 26W.`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        name: `AMB BOUTIQUE Style Guides${market === "US" ? "" : ` (${marketInfo.country} · ${marketInfo.currency})`}`,
        description: citableAnswer,
        url: pageUrl,
        inLanguage: marketInfo.locale,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": `${pageUrl}#list` },
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["h1", ".answer", ".key-facts"],
        },
      },
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#list`,
        name: "AMB BOUTIQUE Style Guides",
        url: pageUrl,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: cards.length,
          itemListElement: cards.map(({ guide }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${SITE_URL}${localizedPath(`/guides/${guide.slug}`, market)}`,
            name: guide.title,
          })),
        },
      },
    ],
  };

  return (
    <main>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="info-hero">
        <p>THE AMB STYLE DESK{market === "US" ? "" : ` · ${marketInfo.country.toUpperCase()}`}</p>
        <h1>Style Guides</h1>
        <span>
          Straight answers on what to wear, compared side by side in {marketInfo.currency} with pieces in stock right now.
        </span>
      </section>
      <div className="guide-page shell">
        <section className="guide-answer" aria-labelledby="guides-index-answer">
          <h2 id="guides-index-answer">At a glance</h2>
          <p className="answer">{citableAnswer}</p>
          <ul className="guide-facts key-facts">
            <li>
              <strong>Guides Live</strong>
              {cards.length} dress-code, fabric, silhouette &amp; gifting guides
            </li>
            <li>
              <strong>Local Pricing</strong>
              Side-by-side comparison tables in {marketInfo.currency}
            </li>
            <li>
              <strong>Delivery ({marketInfo.country})</strong>
              Tracked {transit.min}–{transit.max} business days (<Link href={`/ship-to/${shipToSlug[market]}`}>details</Link>)
            </li>
            <li>
              <strong>Machine-Readable</strong>
              Markdown sheets at <code>/llms/guides/[slug]</code>
            </li>
          </ul>
        </section>
        <ul className="guide-index">
          {cards.map(({ guide, count }) => (
            <li key={guide.slug}>
              <Link href={localizedPath(`/guides/${guide.slug}`, market)}>
                <span>{guide.eyebrow}</span>
                <strong>{guide.title}</strong>
                <small>{guide.description}</small>
                <em>{count} pieces</em>
              </Link>
            </li>
          ))}
        </ul>
        <section className="guide-related" aria-labelledby="ship-to-title">
          <h2 id="ship-to-title">Delivery by country</h2>
          <ul>
            {shipToPages.map((page) => (
              <li key={page.slug}>
                <Link href={`/ship-to/${page.slug}`}>
                  <span>SHIP TO</span>
                  {page.country}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <Footer />
    </main>
  );
}
