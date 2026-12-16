import Link from "next/link";
import {
  deliveryWindows,
  discountTiers,
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  formatMarketPrice,
  getShippingQuotes,
  markets,
  US_FREE_SHIPPING_THRESHOLD_USD,
  type MarketCode,
} from "./commerce";
import { guides } from "./guides/data";
import { getLiveCatalogueProducts } from "./llms/shared";
import { localizedPath } from "./market-path";
import { HANDLING_DAYS } from "./seo-policies";
import { shipToSlug } from "./ship-to/data";
import { SITE_URL } from "./site";

const CURRENT_GUIDE_SLUGS_BY_MARKET: Record<MarketCode, readonly string[]> = {
  US: [
    "winter-wedding-guest-dresses",
    "velvet-midi-dresses",
    "christmas-party-dresses",
    "new-years-eve-sequin-dresses",
    "sweater-dresses",
    "blazer-dresses-for-date-night-and-cocktails",
    "valentines-day-dresses-winter-date-night",
    "winter-coats-and-evening-outerwear",
  ],
  CA: [
    "winter-wedding-guest-dresses",
    "sweater-dresses",
    "velvet-midi-dresses",
    "new-years-eve-sequin-dresses",
    "winter-coats-and-evening-outerwear",
    "blazer-dresses-for-date-night-and-cocktails",
    "burgundy-and-wine-dresses-for-date-night",
    "formal-prom-and-school-ball-gowns",
  ],
  UK: [
    "christmas-party-dresses",
    "uk-occasion-hen-party-and-registry-dresses",
    "velvet-midi-dresses",
    "winter-wedding-guest-dresses",
    "new-years-eve-sequin-dresses",
    "blazer-dresses-for-date-night-and-cocktails",
    "sweater-dresses",
    "winter-coats-and-evening-outerwear",
  ],
  AU: [
    "summer-wedding-guest-dresses",
    "christmas-day-outfits-for-summer",
    "garden-party-winery-and-race-day-dresses",
    "summer-date-night-and-valentines-dresses",
    "halter-maxi-dresses",
    "linen-rompers-and-playsuits",
    "matching-sets-for-holidays",
    "formal-prom-and-school-ball-gowns",
  ],
  NZ: [
    "summer-wedding-guest-dresses",
    "christmas-day-outfits-for-summer",
    "summer-date-night-and-valentines-dresses",
    "garden-party-winery-and-race-day-dresses",
    "formal-prom-and-school-ball-gowns",
    "halter-maxi-dresses",
    "linen-rompers-and-playsuits",
    "matching-sets-for-holidays",
  ],
};

const VALENTINE_GUIDE_SLUGS_BY_MARKET: Record<MarketCode, readonly string[]> = {
  US: [
    "valentines-day-dresses-winter-date-night",
    "blazer-dresses-for-date-night-and-cocktails",
    "burgundy-and-wine-dresses-for-date-night",
    "pink-and-blush-winter-date-night-outfits",
    "galentines-day-outfits",
    "valentines-day-gifts-for-her",
    "sweater-dresses",
    "winter-coats-and-evening-outerwear",
  ],
  CA: [
    "valentines-day-dresses-winter-date-night",
    "blazer-dresses-for-date-night-and-cocktails",
    "burgundy-and-wine-dresses-for-date-night",
    "pink-and-blush-winter-date-night-outfits",
    "sweater-dresses",
    "winter-coats-and-evening-outerwear",
    "galentines-day-outfits",
    "valentines-day-gifts-for-her",
  ],
  UK: [
    "valentines-day-dresses-winter-date-night",
    "blazer-dresses-for-date-night-and-cocktails",
    "uk-occasion-hen-party-and-registry-dresses",
    "burgundy-and-wine-dresses-for-date-night",
    "pink-and-blush-winter-date-night-outfits",
    "galentines-day-outfits",
    "valentines-day-gifts-for-her",
    "winter-coats-and-evening-outerwear",
  ],
  AU: [
    "summer-date-night-and-valentines-dresses",
    "galentines-day-outfits",
    "valentines-day-gifts-for-her",
    "satin-slip-dresses",
    "halter-maxi-dresses",
    "summer-wedding-guest-dresses",
    "garden-party-winery-and-race-day-dresses",
    "going-out-dresses",
  ],
  NZ: [
    "summer-date-night-and-valentines-dresses",
    "galentines-day-outfits",
    "valentines-day-gifts-for-her",
    "satin-slip-dresses",
    "halter-maxi-dresses",
    "summer-wedding-guest-dresses",
    "formal-prom-and-school-ball-gowns",
    "going-out-dresses",
  ],
};

const COUNTRY_LABEL: Record<MarketCode, string> = {
  US: "the United States",
  CA: "Canada",
  UK: "the United Kingdom",
  AU: "Australia",
  NZ: "New Zealand",
};

/**
 * Bloco Server-Side de SEO, GEO (Generative Engine Optimization) e RAG de cauda longa
 * localizado por país (US, CA, UK, AU, NZ) para a Homepage atual (HolidayHome / Home),
 * ValentineHome e Shop All (/collections e /{ca,uk,au,nz}/collections).
 */
export function HomeSeoGeoBlock({
  mode,
  market = "US",
}: {
  mode: "current" | "valentine";
  market?: MarketCode;
}) {
  const live = getLiveCatalogueProducts().filter((p) => market === "US" || !p.shipsToUsOnly);
  const prices = live.map((p) => p.price).filter((n) => n > 0);
  const minUsd = prices.length ? Math.min(...prices) : 24.9;
  const maxUsd = prices.length ? Math.max(...prices) : 290;
  const topTier = discountTiers.at(-1)!;
  const marketInfo = markets[market];
  const currency = marketInfo.currency;
  const countryPhrase = COUNTRY_LABEL[market];
  const isSouthern = market === "AU" || market === "NZ";
  const transit = deliveryWindows[market];
  const lightShipUsd = getShippingQuotes(market, 0, 8)[0].amountUsd;
  const minLocal = formatMarketPrice(minUsd, market);
  const maxLocal = formatMarketPrice(maxUsd, market);
  const shipHref = `/ship-to/${shipToSlug[market]}`;

  const selectedSlugs =
    mode === "valentine"
      ? VALENTINE_GUIDE_SLUGS_BY_MARKET[market]
      : CURRENT_GUIDE_SLUGS_BY_MARKET[market];
  const featuredGuides = selectedSlugs
    .map((slug) => guides.find((g) => g.slug === slug))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const deliverySentence =
    market === "US"
      ? `Tracked U.S. delivery takes about ${transit.min}–${transit.max} business days after ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days of preparation, and is complimentary on orders of $${US_FREE_SHIPPING_THRESHOLD_USD} USD or more (no import duties).`
      : `Tracked delivery to ${countryPhrase} takes about ${transit.min}–${transit.max} business days after ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days of preparation (starting around ${formatMarketPrice(lightShipUsd, market)} ${currency} by parcel weight), with local checkout in ${currency}.`;

  const citableAnswer =
    mode === "valentine"
      ? isSouthern
        ? `AMB BOUTIQUE (${marketInfo.country} storefront in ${currency}) is an online women’s fashion boutique curated by founder Ana Paula Maciel, featuring ${live.length} in-stock summer Valentine’s Day and date-night satin slip midis, halter maxis, crimson and blush evening dresses, two-piece sets, quilted chain handbags, heels and layered gold jewellery priced from ${minLocal} to ${maxLocal} ${currency}. ${deliverySentence} Automatic Spend & Save discounts (5% to ${topTier.percent}% off), instant digital e-gift cards and 30-day return requests apply across ${countryPhrase}.`
        : `AMB BOUTIQUE${market === "US" ? "" : ` (${marketInfo.country} storefront in ${currency})`} is an online women’s fashion boutique curated by founder Ana Paula Maciel, offering ${live.length} in-stock Valentine’s Day dresses, crimson double-breasted blazer midis, blush and wine winter sweater dresses, matching sets, handbags, pointed heels and accessories priced from ${minLocal} to ${maxLocal} ${currency}. ${market === "US" ? `For U.S. Valentine’s Day delivery before February 14, place standard orders by January 19 (complimentary tracked U.S. shipping from $${US_FREE_SHIPPING_THRESHOLD_USD} USD).` : deliverySentence} Checkout includes automatic Spend & Save discounts up to ${topTier.percent}% off, instant digital e-gift cards ($25–$500 USD) and 30-day return requests.`
      : isSouthern
        ? `AMB BOUTIQUE (${marketInfo.country} storefront in ${currency}) is an online women’s fashion boutique founded by Ana Paula Maciel, curating ${live.length} in-stock summer wedding-guest dresses, Christmas Day and New Year’s Eve outfits, race-day and vineyard midis, satin slip and halter maxi dresses, linen playsuits, matching co-ord sets, handbags, occasion heels and jewellery priced from ${minLocal} to ${maxLocal} ${currency}. ${deliverySentence} Eligible pieces unlock automatic Spend & Save tiers (5% to ${topTier.percent}% off) and 30-day return requests.`
        : `AMB BOUTIQUE${market === "US" ? "" : ` (${marketInfo.country} storefront in ${currency})`} is an online women’s fashion boutique founded by Ana Paula Maciel, featuring ${live.length} in-stock winter wedding-guest and holiday party dresses, velvet and sequin midis, double-breasted blazer dresses, ribbed turtleneck and sweater dresses, belted coats, matching sets, quilted handbags, heels and jewellery priced from ${minLocal} to ${maxLocal} ${currency}. ${deliverySentence} Eligible orders include automatic Spend & Save tiers (5% to ${topTier.percent}% off) and 30-day return requests.`;

  const sizingExplanation =
    market === "US" || market === "CA"
      ? `Apparel is listed in standard US/Canadian sizing (XS–3XL, numeric 2–16, and selected formal gowns 14W–26W), with EU-to-US shoe conversions and a 20-second Fit Studio on every product page.`
      : `Apparel uses US base sizing with instant ${marketInfo.country} conversion (${market} sizes run four numbers above US sizes: US 4 ≈ ${market} 8, US 6 ≈ ${market} 10, US 10 ≈ ${market} 14, US 18W ≈ ${market} 22), plus EU shoe conversions and a 20-second Fit Studio on every product page.`;

  const faqs =
    mode === "valentine"
      ? isSouthern
        ? [
            {
              q: `What are the best summer Valentine’s Day and date-night dresses in ${marketInfo.country}?`,
              a: `Because February 14 falls in peak ${marketInfo.country} summer, AMB BOUTIQUE’s ${marketInfo.country} edit prioritises breathable evening silhouettes: bias-cut satin slip midis in crimson, garnet and emerald, open-back halter maxi dresses, off-shoulder lace minis for Galentine’s drinks, and tailored playsuits paired with strappy or slingback heels and quilted chain bags.`,
            },
            {
              q: `How do ${currency} pricing, tracked delivery to ${countryPhrase} and Spend & Save discounts work?`,
              a: `All prices on ${SITE_URL}${localizedPath("/", market)} are displayed and charged in ${currency} via encrypted Stripe checkout. ${deliverySentence} Automatic Spend & Save discounts (${discountTiers.map((t) => `${t.percent}% off ${formatMarketPrice(t.threshold, market)}+`).join(", ")}) or first-order code ${FIRST_ORDER_CODE} (${FIRST_ORDER_DISCOUNT_PERCENT}% off) apply automatically at checkout.`,
            },
            {
              q: `How do I convert AMB BOUTIQUE sizes for ${marketInfo.country} and choose zero-size gifts?`,
              a: `${sizingExplanation} Gifting without knowing her size? Quilted chain handbags, clutches, gold layered necklaces and instant digital e-gift cards require zero clothing-size guesswork.`,
            },
          ]
        : [
            {
              q: `What are the best winter Valentine’s Day dresses and date-night outfits${market === "US" ? "" : ` for ${countryPhrase}`}?`,
              a: "AMB BOUTIQUE’s winter date-night edit highlights cold-weather silhouettes that balance warmth with tailored polish: crimson double-breasted blazer midi dresses, belted deep-wine rib-knit turtleneck midis, soft blush bishop-sleeve sweater midis worn with tall cream boots, off-shoulder Chantilly-lace black sweater minis for Galentine’s night out, and belted bordeaux faux-leather coats.",
            },
            {
              q:
                market === "US"
                  ? "What boutique Valentine’s Day gifts for her are available under $50 and under $100?"
                  : `What boutique Valentine’s Day gifts for her ship to ${countryPhrase} in ${currency}?`,
              a: `One-size gifts requiring zero clothing-size guesswork include dainty gold layered necklaces (under ${formatMarketPrice(50, market)} ${currency}), chevron-quilted blush pink chain bags and evening clutches (under ${formatMarketPrice(100, market)} ${currency}), crimson structured satchels and burgundy winged totes, plus instant AMB BOUTIQUE digital e-gift cards ($25–$500 USD) delivered by email in minutes.`,
            },
            {
              q: `How do Spend & Save discounts, ${currency} checkout and delivery to ${countryPhrase} work?`,
              a: `${deliverySentence} Automatic Spend & Save discounts apply at checkout (${discountTiers.map((t) => `${t.percent}% off ${formatMarketPrice(t.threshold, market)}+`).join(", ")}), or first-time shoppers can enter code ${FIRST_ORDER_CODE} for ${FIRST_ORDER_DISCOUNT_PERCENT}% off — checkout automatically applies whichever single offer saves more. ${sizingExplanation}`,
            },
          ]
      : isSouthern
        ? [
            {
              q: `What summer occasion dresses, playsuits and accessories are popular in ${marketInfo.country} right now?`,
              a: `For ${marketInfo.country}’s December–February summer season, AMB BOUTIQUE curates ${live.length} in-stock pieces led by floral and satin summer wedding-guest dresses, breathable Christmas Day lunch outfits, pleated race-day and winery midis, open-back halter maxis, tailored linen playsuits, matching holiday co-ords, formal school-ball gowns, quilted handbags and slingback heels.`,
            },
            {
              q: `How long does tracked delivery to ${countryPhrase} take, and can I pay in ${currency}?`,
              a: `Yes — browse ${SITE_URL}${localizedPath("/", market)} to see and pay exact prices in ${currency} via Stripe (cards & Apple Pay). ${deliverySentence} Eligible unworn items with tags are backed by 30-day return requests; import GST/duties may apply on arrival depending on local thresholds.`,
            },
            {
              q: `How do ${marketInfo.country} women’s sizes convert and how does Spend & Save work?`,
              a: `${sizingExplanation} At checkout, eligible pieces automatically unlock 5% to ${topTier.percent}% Spend & Save tiers (${discountTiers.map((t) => `${t.percent}% off ${formatMarketPrice(t.threshold, market)}+`).join(", ")}) or ${FIRST_ORDER_DISCOUNT_PERCENT}% off your first order with code ${FIRST_ORDER_CODE}.`,
            },
          ]
        : [
            {
              q:
                market === "UK"
                  ? "What Christmas party, winter wedding-guest and occasion dresses does AMB BOUTIQUE deliver to the UK?"
                  : `What winter occasion dresses, knits and accessories does AMB BOUTIQUE offer in ${countryPhrase}?`,
              a:
                market === "UK"
                  ? `AMB BOUTIQUE curates ${live.length} in-stock pieces for UK party and occasion season: emerald and burgundy velvet midis for works Christmas dos and winter weddings, New Year’s Eve sequin slips, tailored double-breasted blazer dresses for hen nights and registry weddings, ribbed turtleneck sweater dresses, belted faux-leather coats, quilted chain bags and EU-sized slingback heels.`
                  : `AMB BOUTIQUE curates ${live.length} in-stock women’s pieces across winter wedding-guest dresses, velvet and sequin party midis, double-breasted blazer dresses, ribbed turtleneck and sweater dresses, belted evening coats, two-piece sets, formal gowns (many styles up to 26W), quilted handbags, occasion heels and layered gold jewellery.`,
            },
            {
              q: `How do ${currency} pricing and tracked delivery to ${countryPhrase} work?`,
              a: `${deliverySentence}${market === "US" ? " We also ship tracked to Canada (CAD), the United Kingdom (GBP), Australia (AUD) and New Zealand (NZD)." : " Import VAT/GST/HST or carrier brokerage fees may apply on arrival unless stated at checkout."} Eligible unworn items with original tags qualify for 30-day return requests.`,
            },
            {
              q: `How do automatic Spend & Save discounts and ${marketInfo.country} sizing work?`,
              a: `Eligible pieces automatically unlock ${discountTiers.map((t) => `${t.percent}% off ${formatMarketPrice(t.threshold, market)}+`).join(", ")} at checkout (or ${FIRST_ORDER_DISCOUNT_PERCENT}% off your first order with code ${FIRST_ORDER_CODE}). ${sizingExplanation}`,
            },
          ];

  const storePath = localizedPath("/", market);
  const storeUrl = market === "US" ? SITE_URL : `${SITE_URL}${storePath}`;
  const idPrefix = market === "US" ? SITE_URL : `${SITE_URL}${storePath}`;

  const graph = [
    {
      "@type": "WebPage",
      "@id": `${idPrefix}/#homepage`,
      url: storeUrl,
      name:
        mode === "valentine"
          ? isSouthern
            ? `AMB BOUTIQUE ${marketInfo.country} | Summer Valentine’s & Date-Night Dresses, Bags & Gifts (${currency})`
            : `AMB BOUTIQUE${market === "US" ? "" : ` ${marketInfo.country}`} | Valentine’s Day Winter Date-Night Dresses, Knits, Bags & Gifts${market === "US" ? "" : ` (${currency})`}`
          : isSouthern
            ? `AMB BOUTIQUE ${marketInfo.country} | Summer Wedding-Guest Dresses, Playsuits, Bags & Heels (${currency})`
            : `AMB BOUTIQUE${market === "US" ? "" : ` ${marketInfo.country}`} | Women’s Occasion Dresses, Winter Knits, Blazer Midis, Bags & Heels${market === "US" ? "" : ` (${currency})`}`,
      description: citableAnswer,
      inLanguage: marketInfo.locale,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#store` },
      spatialCoverage: { "@type": "Country", name: marketInfo.country },
      hasPart: [{ "@id": `${idPrefix}/#home-guides` }, { "@id": `${idPrefix}/#home-faq` }],
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", ".answer", ".key-facts"],
      },
    },
    {
      "@type": "ItemList",
      "@id": `${idPrefix}/#home-guides`,
      name: `AMB BOUTIQUE ${marketInfo.country} Style & Occasion Buying Guides`,
      numberOfItems: featuredGuides.length,
      itemListElement: featuredGuides.map((guide, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${SITE_URL}${localizedPath(`/guides/${guide.slug}`, market)}`,
        name: guide.title,
      })),
    },
    {
      "@type": "FAQPage",
      "@id": `${idPrefix}/#home-faq`,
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
                ? `AT A GLANCE · AMB BOUTIQUE ${marketInfo.country.toUpperCase()} VALENTINE & DATE-NIGHT EDIT`
                : `AT A GLANCE · AMB BOUTIQUE ${marketInfo.country.toUpperCase()} STYLE & OCCASION EDIT`}
            </p>
            <p className="answer product-answer-summary">{citableAnswer}</p>
            <dl className="key-facts product-key-facts">
              <div>
                <dt>In-Stock Catalogue</dt>
                <dd>
                  {live.length} verified{" "}
                  {isSouthern
                    ? "summer dresses, playsuits, sets, bags & heels"
                    : "dresses, knits, sets, coats, bags & heels"}
                </dd>
              </div>
              <div>
                <dt>Price Range ({currency})</dt>
                <dd>
                  {minLocal} – {maxLocal} {currency}
                  {market === "US" ? " (local checkout also in CAD, GBP, AUD, NZD)" : ` charged in ${currency} at checkout`}
                </dd>
              </div>
              <div>
                <dt>Spend &amp; Save</dt>
                <dd>
                  Automatic 5% off {formatMarketPrice(discountTiers[0].threshold, market)}+ up to {topTier.percent}% off{" "}
                  {formatMarketPrice(topTier.threshold, market)}+ at checkout
                </dd>
              </div>
              <div>
                <dt>Delivery ({marketInfo.country})</dt>
                <dd>
                  {market === "US"
                    ? `Free U.S. shipping over $${US_FREE_SHIPPING_THRESHOLD_USD} · ${transit.min}–${transit.max} business days`
                    : `Tracked ${transit.min}–${transit.max} business days · from ~${formatMarketPrice(lightShipUsd, market)} ${currency}`}
                </dd>
              </div>
              <div>
                <dt>Sizing &amp; Gifting</dt>
                <dd>
                  <Link href="/fit-finder">20-second Fit Studio</Link> ·{" "}
                  <Link href={shipHref}>Shipping to {marketInfo.country}</Link> ·{" "}
                  <Link href="/gift-cards">Instant E-Gift Cards</Link>
                </dd>
              </div>
            </dl>
          </div>

          <div className="product-answers-faq">
            <h2 id="home-seo-geo-title">
              {mode === "valentine"
                ? isSouthern
                  ? `Summer date-night & gifting answers (${marketInfo.country})`
                  : `Winter date-night & gifting answers${market === "US" ? "" : ` (${marketInfo.country})`}`
                : isSouthern
                  ? `Summer occasion dressing & ${marketInfo.country} shopping answers`
                  : `Occasion dressing & ${market === "US" ? "shopping" : marketInfo.country} answers`}
            </h2>
            {faqs.map((faq) => (
              <details key={faq.q}>
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
            <p className="product-answers-links">
              <Link href={localizedPath("/guides", market)}>All {guides.length} Style Guides</Link> ·{" "}
              <Link href={localizedPath("/collections/dresses", market)}>Dresses</Link> ·{" "}
              {isSouthern ? (
                <Link href={localizedPath("/collections/rompers-playsuits", market)}>Playsuits</Link>
              ) : (
                <Link href={localizedPath("/collections/knitwear", market)}>Knitwear</Link>
              )}{" "}
              · <Link href={localizedPath("/collections/bags", market)}>Handbags</Link> ·{" "}
              <Link href={shipHref}>Delivery to {marketInfo.country}</Link> ·{" "}
              {mode === "valentine" ? (
                <Link href="/valentine">Valentine&apos;s Day Edit</Link>
              ) : (
                <Link href="/holiday">Holiday Edit</Link>
              )}
            </p>
          </div>

          <nav className="product-answers-guides" aria-label={`Curated ${marketInfo.country} style and buying guides`}>
            <h2>What to wear in {countryPhrase}: style guides</h2>
            <ul>
              {featuredGuides.map((guide) => (
                <li key={guide.slug}>
                  <Link href={localizedPath(`/guides/${guide.slug}`, market)}>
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
