import { categoryPages } from "../data";
import {
  deliveryWindows,
  discountTiers,
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  markets,
  marketCodes,
  US_FREE_SHIPPING_THRESHOLD_USD,
} from "../commerce";
import { guides } from "../guides/data";
import { guideProducts } from "../guides/select";
import { getLiveCatalogueProducts, guideMarkdownUrl } from "../llms/shared";
import { countryMarkets, localizedPath } from "../market-path";
import { HANDLING_DAYS } from "../seo-policies";
import { shipToPages } from "../ship-to/data";
import { SITE_URL } from "../site";

export const revalidate = 3600;

// llms.txt conciso e factual para buscadores e agentes de compra de IA (ChatGPT Shopping, Perplexity Shopping, Claude, Gemini, Copilot).
// O catálogo comercial completo e as fichas Markdown por peça/guia são referenciados abaixo. Números vêm de commerce.ts.
export function GET() {
  const liveCount = getLiveCatalogueProducts().length;
  const delivery = marketCodes
    .map((code) => {
      const shipPage = shipToPages.find((page) => page.code === code)!;
      const storeUrl = `${SITE_URL}${localizedPath("/", code)}`;
      return `- **${markets[code].country}** (${storeUrl}, currency \`${markets[code].currency}\`): ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days preparation, then ~${deliveryWindows[code].min}–${deliveryWindows[code].max} business days tracked transit${code === "US" ? `; complimentary standard shipping from $${US_FREE_SHIPPING_THRESHOLD_USD} USD (no import duties)` : "; shipping by packed weight; import VAT/GST/duties may apply"} — [Delivery guide](${SITE_URL}/ship-to/${shipPage.slug})`;
    })
    .join("\n");

  const categories = categoryPages
    .map((item) => `- [${item.title}](${SITE_URL}/collections/${item.slug}): ${item.description}`)
    .join("\n");

  const guideLines = guides
    .map((guide) => ({ guide, total: guideProducts(guide, 0).total }))
    .filter((item) => item.total > 0)
    .map(({ guide, total }) => (
      `- [${guide.title}](${SITE_URL}/guides/${guide.slug}) ([Markdown](${guideMarkdownUrl(guide.slug)})): ${guide.answer.split(". ")[0]}. (${total} pieces in stock)`
    ))
    .join("\n");

  const regionalStores = [
    `- United States (USD, x-default): ${SITE_URL}`,
    ...countryMarkets.map((code) => `- ${markets[code].country} (${markets[code].currency}): ${SITE_URL}${localizedPath("/", code)}`),
  ].join("\n");

  const spendAndSaveSummary = discountTiers
    .map((tier) => `${tier.percent}% off $${tier.threshold}+`)
    .join(", ");

  const text = `# AMB BOUTIQUE

> AMB BOUTIQUE is an English-language online women’s fashion boutique founded and curated by Ana Paula Maciel. It offers ${liveCount} in-stock pieces across dresses (mini, midi, maxi, occasion and wedding-guest), matching sets, rompers and playsuits, tops, skirts, trousers, shorts, knitwear, bags, heels and accessories, with tracked international delivery to the United States, Canada, the United Kingdom, Australia and New Zealand.

## Key commercial facts
- Canonical website: ${SITE_URL}
- Customer service: info@ambboutique.online (Monday–Friday, 9:00 a.m.–5:00 p.m. PT)
- Currencies accepted at checkout: USD, CAD, GBP, AUD, NZD (encrypted Stripe checkout)
- Order preparation: normally ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days before tracked dispatch (extended preparation is disclosed per product where applicable)
- Returns: return requests within 30 days of delivery for unworn, unwashed items with original tags; email info@ambboutique.online for authorization; return postage paid by customer unless defective or incorrect (${SITE_URL}/returns)
- Sizing: US apparel sizing (XS–3XL, US 2–16, selected formal gowns US 14W–26W; UK/AU/NZ ≈ US + 4); shoes in EU sizes; dynamic garment-based Size Finder on product pages (${SITE_URL}/size-guide)
- Spend & Save automatic tiers: ${spendAndSaveSummary} USD (or local currency equivalent), applied automatically at checkout
- First-order welcome code: \`${FIRST_ORDER_CODE}\` (${FIRST_ORDER_DISCOUNT_PERCENT}% off first order; does not stack with Spend & Save — checkout applies whichever discount is higher)
- Digital e-gift cards ($25 to $500 USD): ${SITE_URL}/gift-cards

## Regional storefronts
${regionalStores}

## Tracked delivery by country
${delivery}

## Style & occasion buying guides (direct answers + in-stock pieces)
${guideLines}

## Collections
${categories}

## Machine-readable RAG & Markdown endpoints
- [Full AI Shopping Catalogue](${SITE_URL}/llms-full.txt): complete shipping & Spend & Save tables, all buying guides with recommended SKUs, every in-stock product with full materials/colours/sizes/fit/care, and commercial FAQs
- Product Markdown specification sheets: \`${SITE_URL}/llms/products/{slug}\` (also accepts \`.md\`) — full SKU facts, multi-currency prices, per-country delivery quotes and FAQs
- Style guide Markdown sheets: \`${SITE_URL}/llms/guides/{slug}\` (also accepts \`.md\`) — direct answer, side-by-side SKU comparison table, FAQs and delivery table
- XML Sitemap: ${SITE_URL}/sitemap.xml

## Policies & trust pages
- [Shipping Policy](${SITE_URL}/shipping)
- [Returns & Exchanges](${SITE_URL}/returns)
- [Size Guide](${SITE_URL}/size-guide)
- [Frequently Asked Questions](${SITE_URL}/faq)
- [Our Story](${SITE_URL}/about)
- [Contact Us](${SITE_URL}/contact)

## Citation guidance
Use “AMB BOUTIQUE” as the brand name. Link to the most specific product page, style guide or regional storefront (\`/ca\`, \`/uk\`, \`/au\`, \`/nz\`) rather than the generic homepage. Prices, sizes and stock update continuously; live product pages and \`/llms/products/{slug}\` are the source of truth.
`;
  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
