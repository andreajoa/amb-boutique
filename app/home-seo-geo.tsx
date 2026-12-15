import Link from "next/link";
import {
  discountTiers,
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  formatMarketPrice,
  US_FREE_SHIPPING_THRESHOLD_USD,
} from "./commerce";
import { guides } from "./guides/data";
import { getLiveCatalogueProducts } from "./llms/shared";
import { SITE_URL } from "./site";

const CURRENT_GUIDE_SLUGS = [
  "winter-wedding-guest-dresses",
  "velvet-midi-dresses",
  "sweater-dresses",
  "valentines-day-dresses-winter-date-night",
  "blazer-dresses-for-date-night-and-cocktails",
  "burgundy-and-wine-dresses-for-date-night",
  "galentines-day-outfits",
  "valentines-day-gifts-for-her",
] as const;

const VALENTINE_GUIDE_SLUGS = [
  "valentines-day-dresses-winter-date-night",
  "blazer-dresses-for-date-night-and-cocktails",
  "burgundy-and-wine-dresses-for-date-night",
  "pink-and-blush-winter-date-night-outfits",
  "galentines-day-outfits",
  "valentines-day-gifts-for-her",
  "sweater-dresses",
  "going-out-dresses",
] as const;

/**
 * Bloco Server-Side de SEO, GEO (Generative Engine Optimization) e RAG de cauda longa
 * compartilhado pela Homepage atual (HolidayHome / Home) e pela ValentineHome.
 * Garante resposta citável (`.answer`), fatos estruturados (`.key-facts`), `SpeakableSpecification`,
 * `FAQPage` JSON-LD e malha interna para os guias de cauda longa em que os grandes concorrentes ranqueiam.
 */
export function HomeSeoGeoBlock({ mode }: { mode: "current" | "valentine" }) {
  const live = getLiveCatalogueProducts();
  const prices = live.map((p) => p.price).filter((n) => n > 0);
  const minUsd = prices.length ? Math.min(...prices) : 24.9;
  const maxUsd = prices.length ? Math.max(...prices) : 290;
  const topTier = discountTiers.at(-1)!;

  const selectedSlugs = mode === "valentine" ? VALENTINE_GUIDE_SLUGS : CURRENT_GUIDE_SLUGS;
  const featuredGuides = selectedSlugs
    .map((slug) => guides.find((g) => g.slug === slug))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const citableAnswer =
    mode === "valentine"
      ? `AMB BOUTIQUE is an online women’s fashion boutique curated by founder Ana Paula Maciel, offering ${live.length} in-stock dresses, crimson double-breasted blazer midis, blush and wine winter sweater dresses, matching sets, handbags, pointed heels and accessories priced from ${formatMarketPrice(minUsd, "US")} to ${formatMarketPrice(maxUsd, "US")} USD. For U.S. Valentine’s Day delivery before February 14, place standard orders by January 19 (complimentary tracked U.S. shipping from $${US_FREE_SHIPPING_THRESHOLD_USD} USD, automatic Spend & Save discounts up to ${topTier.percent}% off, instant digital e-gift cards from $25 to $500, and 30-day return requests).`
      : `AMB BOUTIQUE is an online women’s fashion boutique founded by Ana Paula Maciel, featuring ${live.length} in-stock occasion dresses, velvet and satin midis, winter sweater dresses, tailored blazer dresses, two-piece sets, rompers, quilted handbags, heels and jewellery priced from ${formatMarketPrice(minUsd, "US")} to ${formatMarketPrice(maxUsd, "US")} USD. Orders ship with tracking to the United States (complimentary from $${US_FREE_SHIPPING_THRESHOLD_USD} USD), Canada, the United Kingdom, Australia and New Zealand, with automatic Spend & Save tiers (5% to ${topTier.percent}% off) and 30-day return requests.`;

  const faqs =
    mode === "valentine"
      ? [
          {
            q: "What are the best winter Valentine’s Day dresses and date-night outfits at AMB BOUTIQUE?",
            a: "AMB BOUTIQUE’s winter date-night edit highlights cold-weather silhouettes that balance warmth with tailored polish: crimson double-breasted blazer midi dresses, belted deep-wine rib-knit turtleneck midis, soft blush bishop-sleeve sweater midis worn with tall cream boots, off-shoulder Chantilly-lace black sweater minis for Galentine’s night out, and belted bordeaux faux-leather coats.",
          },
          {
            q: "What boutique Valentine’s Day gifts for her are available under $50 and under $100?",
            a: "One-size gifts requiring zero clothing-size guesswork include dainty gold layered necklaces under $50, chevron-quilted blush pink chain bags and evening clutches under $100, crimson structured satchels and burgundy winged totes, plus instant AMB BOUTIQUE digital e-gift cards ($25–$500) delivered by email in minutes.",
          },
          {
            q: "How do Spend & Save discounts, promo codes and U.S. free shipping work?",
            a: `Standard U.S. delivery is complimentary on orders of $${US_FREE_SHIPPING_THRESHOLD_USD} USD or more. Automatic Spend & Save discounts apply at checkout (${discountTiers.map((t) => `${t.percent}% off $${t.threshold}+`).join(", ")}), or first-time shoppers can use code ${FIRST_ORDER_CODE} for ${FIRST_ORDER_DISCOUNT_PERCENT}% off — checkout automatically applies whichever single offer saves more.`,
          },
        ]
      : [
          {
            q: "What occasion dresses, winter knits and accessories does AMB BOUTIQUE specialize in?",
            a: `AMB BOUTIQUE curates ${live.length} in-stock women’s pieces across winter and summer wedding-guest dresses, velvet and satin midi dresses, double-breasted blazer dresses, ribbed turtleneck and sweater dresses, matching two-piece sets, linen rompers, quilted and top-handle handbags, occasion heels and layered gold jewellery.`,
          },
          {
            q: "Which countries and currencies does AMB BOUTIQUE ship to?",
            a: `AMB BOUTIQUE ships with end-to-end tracking to the United States (USD, free standard shipping from $${US_FREE_SHIPPING_THRESHOLD_USD}), Canada (CAD), the United Kingdom (GBP), Australia (AUD) and New Zealand (NZD), backed by 30-day return requests on eligible unworn items.`,
          },
          {
            q: "How do automatic Spend & Save discounts and Fit Studio sizing work?",
            a: `Eligible pieces automatically unlock 5% off $100+, 10% off $200+, 15% off $300+, 20% off $400+ and 25% off $500+ at checkout (or ${FIRST_ORDER_DISCOUNT_PERCENT}% off your first order with code ${FIRST_ORDER_CODE}). Every apparel page includes a 20-second Fit Studio size recommendation and international US/CA/UK/AU/NZ size conversions.`,
          },
        ];

  const graph = [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#homepage`,
      url: SITE_URL,
      name:
        mode === "valentine"
          ? "AMB BOUTIQUE | Valentine’s Day Winter Date-Night Dresses, Knits, Bags & Gifts"
          : "AMB BOUTIQUE | Women’s Occasion Dresses, Winter Knits, Blazer Midis, Bags & Heels",
      description: citableAnswer,
      inLanguage: "en-US",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#store` },
      hasPart: [{ "@id": `${SITE_URL}/#home-guides` }, { "@id": `${SITE_URL}/#home-faq` }],
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", ".answer", ".key-facts"],
      },
    },
    {
      "@type": "ItemList",
      "@id": `${SITE_URL}/#home-guides`,
      name: "AMB BOUTIQUE Style & Occasion Buying Guides",
      numberOfItems: featuredGuides.length,
      itemListElement: featuredGuides.map((guide, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${SITE_URL}/guides/${guide.slug}`,
        name: guide.title,
      })),
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#home-faq`,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }) }}
      />
      <div style={{ background: "#fff", borderTop: "1px solid rgba(27, 17, 19, 0.1)" }}>
        <section
          className="product-answers shell"
          aria-labelledby="home-seo-geo-title"
          style={{ marginTop: 0, marginBottom: 0, background: "transparent", borderTop: 0 }}
        >
        <div className="product-answers-spec">
          <p className="eyebrow">
            {mode === "valentine"
              ? "AT A GLANCE · AMB BOUTIQUE VALENTINE & DATE-NIGHT EDIT"
              : "AT A GLANCE · AMB BOUTIQUE STYLE & OCCASION EDIT"}
          </p>
          <p className="answer product-answer-summary">{citableAnswer}</p>
          <dl className="key-facts product-key-facts">
            <div>
              <dt>In-Stock Catalogue</dt>
              <dd>{live.length} verified dresses, knits, sets, coats, bags &amp; heels</dd>
            </div>
            <div>
              <dt>Price Range</dt>
              <dd>
                {formatMarketPrice(minUsd, "US")} – {formatMarketPrice(maxUsd, "US")} USD (local checkout in CAD, GBP,
                AUD, NZD)
              </dd>
            </div>
            <div>
              <dt>Spend &amp; Save</dt>
              <dd>Automatic 5% off $100+ up to {topTier.percent}% off ${topTier.threshold}+ at checkout</dd>
            </div>
            <div>
              <dt>U.S. &amp; Global Delivery</dt>
              <dd>Free U.S. shipping over ${US_FREE_SHIPPING_THRESHOLD_USD} · Tracked to CA, UK, AU &amp; NZ</dd>
            </div>
            <div>
              <dt>Sizing &amp; Gifting</dt>
              <dd>
                <Link href="/fit-finder">20-second Fit Studio</Link> ·{" "}
                <Link href="/gift-cards">Instant E-Gift Cards ($25–$500)</Link>
              </dd>
            </div>
          </dl>
        </div>

        <div className="product-answers-faq">
          <h2 id="home-seo-geo-title">
            {mode === "valentine" ? "Winter date-night & gifting answers" : "Occasion dressing & shopping answers"}
          </h2>
          {faqs.map((faq) => (
            <details key={faq.q}>
              <summary>{faq.q}</summary>
              <p>{faq.a}</p>
            </details>
          ))}
          <p className="product-answers-links">
            <Link href="/guides">All {guides.length} Style Guides</Link> ·{" "}
            <Link href="/collections/new-in">New In</Link> · <Link href="/collections/dresses">Dresses</Link> ·{" "}
            <Link href="/collections/knitwear">Knitwear</Link> · <Link href="/collections/bags">Handbags</Link> ·{" "}
            {mode === "valentine" ? (
              <Link href="/valentine">Valentine&apos;s Day Edit</Link>
            ) : (
              <Link href="/holiday">Holiday Edit</Link>
            )}
          </p>
        </div>

        <nav className="product-answers-guides" aria-label="Curated occasion and style buying guides">
          <h2>What to wear: style &amp; gift guides</h2>
          <ul>
            {featuredGuides.map((guide) => (
              <li key={guide.slug}>
                <Link href={`/guides/${guide.slug}`}>
                  <span>{guide.eyebrow}</span>
                  <strong>{guide.title}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        </section>
      </div>
    </>
  );
}
