import Link from "next/link";
import type { Product } from "../data";
import {
  discountTiers,
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  formatMarketPrice,
  US_FREE_SHIPPING_THRESHOLD_USD,
} from "../commerce";
import { guides } from "../guides/data";
import {
  formatProductPriceForMarket,
  productAllSizes,
  productColoursLabel,
  productInStockSizes,
  productSilhouetteAndMaterialSummary,
} from "../llms/shared";
import { SITE_URL } from "../site";
import { valentineEdits, type ValentineEdit } from "./edits";
import { valentineDeliveryOpen } from "./window";

export function valentineMarkdownUrl(editSlug?: string): string {
  return editSlug
    ? `${SITE_URL}/llms/valentine?edit=${encodeURIComponent(editSlug)}`
    : `${SITE_URL}/llms/valentine`;
}

export function ValentineSeoSection({
  items,
  edit,
}: {
  items: Product[];
  edit?: ValentineEdit;
}) {
  const pagePath = edit ? `/valentine/${edit.slug}` : "/valentine";
  const pageUrl = `${SITE_URL}${pagePath}`;
  const title = edit ? edit.title : "The Valentine’s Day Edit";
  const subtitle = edit
    ? edit.subtitle
    : "Winter date-night dresses, crimson blazer tailoring, blush sweater midis, wine rib-knit turtlenecks, quilted chain bags, scarlet pumps and instant digital e-gift cards.";

  const prices = items.map((p) => p.price).filter((n) => n > 0);
  const minUsd = prices.length ? Math.min(...prices) : 0;
  const maxUsd = prices.length ? Math.max(...prices) : 0;
  const topTier = discountTiers.at(-1)!;
  const beforeCutoff = valentineDeliveryOpen();

  const citableAnswer = edit
    ? `${edit.title} by AMB BOUTIQUE curates ${items.length} in-stock pieces priced from ${formatMarketPrice(minUsd, "US")} to ${formatMarketPrice(maxUsd, "US")} USD. ${edit.subtitle} Every piece in this edit is eligible for automatic Spend & Save discounts up to ${topTier.percent}% off at checkout, complimentary tracked U.S. shipping from $${US_FREE_SHIPPING_THRESHOLD_USD} USD, international delivery to Canada, the UK, Australia and New Zealand, and 30-day return requests.`
    : `AMB BOUTIQUE’s U.S. Valentine’s Day Winter Edit features ${items.length} in-stock cold-weather date-night dresses, crimson double-breasted blazer midis, soft blush sweater dresses, belted wine rib-knit midis, quilted handbags, heels and jewellery priced from ${formatMarketPrice(minUsd, "US")} to ${formatMarketPrice(maxUsd, "US")} USD. ${beforeCutoff ? "Place standard U.S. orders by January 19 to arrive before February 14" : "Send an instant AMB BOUTIQUE digital e-gift card ($25–$500) by email in minutes"}, with automatic Spend & Save discounts (5% to ${topTier.percent}% off) and complimentary U.S. shipping over $${US_FREE_SHIPPING_THRESHOLD_USD}.`;

  const faqs = [
    {
      q: edit
        ? `What pieces and price range are in AMB BOUTIQUE’s ${edit.title}?`
        : "What to wear for a winter Valentine’s Day dinner or Galentine’s night out?",
      a: edit
        ? `${edit.title} currently includes ${items.length} in-stock pieces priced from ${formatMarketPrice(minUsd, "US")} to ${formatMarketPrice(maxUsd, "US")} USD. ${edit.subtitle}`
        : `For cold-weather February reservations, choose structured long-sleeve silhouettes that stay warm without sacrificing polish: a crimson double-breasted blazer midi dress, a belted wine rib-knit turtleneck midi, a blush bishop-sleeve sweater dress with tall cream boots, or a black off-shoulder sweater mini trimmed with Chantilly lace (${items.length} in-stock pieces from ${formatMarketPrice(minUsd, "US")} to ${formatMarketPrice(maxUsd, "US")} USD).`,
    },
    {
      q: "When is the U.S. shipping cut-off for Valentine’s Day (February 14) delivery?",
      a: `Standard U.S. orders are prepared in 1–2 business days and delivered in about 12–18 business days with tracking (complimentary over $${US_FREE_SHIPPING_THRESHOLD_USD} USD). Place standard U.S. orders by January 19 to arrive before February 14; if you are shopping closer to February 14, AMB BOUTIQUE digital e-gift cards ($25–$500) deliver by email in minutes.`,
    },
    {
      q: "How do Spend & Save discounts and welcome promo codes apply to Valentine’s Day outfits?",
      a: `Every piece in this edit qualifies for automatic Spend & Save tiers at checkout: ${discountTiers.map((t) => `${t.percent}% off $${t.threshold}+`).join(", ")} USD. First-time shoppers may also enter ${FIRST_ORDER_CODE} for ${FIRST_ORDER_DISCOUNT_PERCENT}% off; offers do not stack, and checkout automatically gives you whichever discount saves more.`,
    },
    {
      q: "What are the best zero-sizing Valentine’s Day gifts for her under $50 and under $100?",
      a: "If you do not know her dress size, choose a one-size piece: dainty gold layered necklaces under $50, chevron-quilted blush pink chain bags and evening clutches under $100, structured crimson leather-look satchels and burgundy winged totes, or an instant digital e-gift card ($25–$500). All eligible physical items include 30-day return requests.",
    },
  ];

  const matchedGuides = guides
    .map((guide, order) => ({
      guide,
      order,
      isVal: /valentine|date-night|galentine|blazer-dresses/.test(guide.slug),
      hits: items.filter((p) => guide.match(p)).length,
    }))
    .filter((row) => row.hits > 0 || row.isVal)
    .sort((a, b) => Number(b.isVal) - Number(a.isVal) || b.hits - a.hits || a.order - b.order)
    .slice(0, 6)
    .map((row) => row.guide);

  const comparedItems = items.slice(0, 8);

  const graph = [
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: `${title} | AMB BOUTIQUE`,
      description: subtitle,
      inLanguage: "en-US",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#store` },
      mainEntity: { "@id": `${pageUrl}#collection` },
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      hasPart: [{ "@id": `${pageUrl}#faq` }],
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: ["h1", ".answer", ".key-facts"],
      },
    },
    {
      "@type": "CollectionPage",
      "@id": `${pageUrl}#collection`,
      name: title,
      description: subtitle,
      url: pageUrl,
      inLanguage: "en-US",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: items.length,
        itemListElement: items.slice(0, 48).map((product, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${SITE_URL}/products/${product.slug}`,
          name: product.name,
        })),
      },
    },
    {
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: edit
        ? [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "The Valentine’s Day Edit", item: `${SITE_URL}/valentine` },
            { "@type": "ListItem", position: 3, name: edit.title, item: pageUrl },
          ]
        : [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "The Valentine’s Day Edit", item: pageUrl },
          ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }) }}
      />
      <section className="product-answers shell" aria-labelledby="valentine-seo-answers-title">
        <div className="product-answers-spec">
          <p className="eyebrow">AT A GLANCE · VALENTINE&apos;S DAY U.S. EDIT</p>
          <p className="answer product-answer-summary">{citableAnswer}</p>
          <dl className="key-facts product-key-facts">
            <div>
              <dt>In-Stock Pieces</dt>
              <dd>{items.length} verified winter date-night &amp; gift pieces</dd>
            </div>
            <div>
              <dt>Price Range (USD)</dt>
              <dd>
                {formatMarketPrice(minUsd, "US")} – {formatMarketPrice(maxUsd, "US")} USD
              </dd>
            </div>
            <div>
              <dt>Automatic Spend &amp; Save</dt>
              <dd>{discountTiers.map((t) => `${t.percent}% ($${t.threshold}+)`).join(" · ")}</dd>
            </div>
            <div>
              <dt>U.S. Feb 14 Cut-Off</dt>
              <dd>Order by Jan 19 · Free U.S. shipping over ${US_FREE_SHIPPING_THRESHOLD_USD}</dd>
            </div>
            <div>
              <dt>Instant Last-Minute Gift</dt>
              <dd>
                <Link href="/gift-cards">Digital E-Gift Cards ($25–$500) by email in minutes</Link>
              </dd>
            </div>
            <div>
              <dt>Returns &amp; Markets</dt>
              <dd>30-day returns · Ships to US, CA, UK, AU &amp; NZ</dd>
            </div>
          </dl>

          {comparedItems.length > 0 && (
            <div className="guide-table-wrap" style={{ marginTop: 22 }}>
              <table className="guide-table">
                <caption>
                  Quick comparison of featured in-stock pieces in {title} (USD).
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Piece</th>
                    <th scope="col">Price</th>
                    <th scope="col">Colours</th>
                    <th scope="col">Sizes in stock</th>
                    <th scope="col">Silhouette &amp; Material</th>
                  </tr>
                </thead>
                <tbody>
                  {comparedItems.map((product) => {
                    const inStockSizes = productInStockSizes(product);
                    const sizeText = inStockSizes.length
                      ? inStockSizes.join(", ")
                      : productAllSizes(product).join(", ") || "One Size";
                    return (
                      <tr key={product.slug}>
                        <th scope="row">
                          <Link href={`/products/${product.slug}`}>{product.name}</Link>
                        </th>
                        <td data-label="Price">{formatProductPriceForMarket(product, "US")}</td>
                        <td data-label="Colours">{productColoursLabel(product)}</td>
                        <td data-label="Sizes in stock">{sizeText}</td>
                        <td data-label="Silhouette & material">{productSilhouetteAndMaterialSummary(product)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="product-answers-faq">
          <h2 id="valentine-seo-answers-title">{title}: date-night &amp; gifting questions</h2>
          {faqs.map((faq) => (
            <details key={faq.q}>
              <summary>{faq.q}</summary>
              <p>{faq.a}</p>
            </details>
          ))}
          <p className="product-answers-links">
            <Link href="/fit-finder">20-Second Fit Studio</Link> · <Link href="/size-guide">Size guide</Link> ·{" "}
            <Link href="/gift-cards">Valentine E-Gift Cards</Link> · <Link href="/shipping">Shipping</Link> ·{" "}
            <Link href="/returns">30-day returns</Link>
          </p>
        </div>

        <nav className="product-answers-guides" aria-label="Valentine and date-night style guides">
          <h2>Date-night &amp; gift buying guides</h2>
          <ul>
            {matchedGuides.map((guide) => (
              <li key={guide.slug}>
                <Link href={`/guides/${guide.slug}`}>
                  <span>{guide.eyebrow}</span>
                  <strong>{guide.title}</strong>
                </Link>
              </li>
            ))}
          </ul>
          {!edit && (
            <p className="product-answers-links" style={{ marginTop: 14 }}>
              {valentineEdits.map((e, i) => (
                <span key={e.slug}>
                  {i > 0 && " · "}
                  <Link href={`/valentine/${e.slug}`}>{e.title}</Link>
                </span>
              ))}
            </p>
          )}
        </nav>
      </section>
    </>
  );
}
