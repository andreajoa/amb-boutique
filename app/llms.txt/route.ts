import { categoryPages, products } from "../data";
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
import { allValentineProducts, valentineEditProducts, valentineEdits } from "../valentine/edits";
import { valentineMarkdownUrl } from "../valentine/valentine-seo";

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
    `- United States (USD, x-default — Northern-Hemisphere winter occasion, holiday & Valentine’s date-night edit): ${SITE_URL} ([Markdown](${SITE_URL}/llms/markets/us))`,
    ...countryMarkets.map((code) => {
      const season =
        code === "AU" || code === "NZ"
          ? "Southern-Hemisphere summer weddings, race days, Christmas lunch & summer date-night edit"
          : "Northern-Hemisphere winter weddings, Christmas/NYE parties, blazer & sweater dresses edit";
      return `- ${markets[code].country} (${markets[code].currency} — ${season}): ${SITE_URL}${localizedPath("/", code)} ([Markdown](${SITE_URL}/llms/markets/${code.toLowerCase()}))`;
    }),
  ].join("\n");

  const spendAndSaveSummary = discountTiers
    .map((tier) => `${tier.percent}% off $${tier.threshold}+`)
    .join(", ");

  const valentineTotal = allValentineProducts(products).length;
  const valentineLines = [
    `- [The Valentine’s Day U.S. Winter Edit](${SITE_URL}/valentine) ([Markdown](${valentineMarkdownUrl()})): Cold-weather date-night blazer dresses, blush & wine winter sweater midis, quilted chain bags, pointed scarlet heels and zero-sizing gifts (${valentineTotal} pieces in stock; U.S. standard delivery cut-off for February 14 arrival: January 19; instant digital e-gift cards $25–$500 available 24/7).`,
    ...valentineEdits
      .map((edit) => ({ edit, count: valentineEditProducts(products, edit).length }))
      .filter((row) => row.count > 0)
      .map(
        ({ edit, count }) =>
          `- [${edit.title}](${SITE_URL}/valentine/${edit.slug}) ([Markdown](${valentineMarkdownUrl(edit.slug)})): ${edit.subtitle} (${count} pieces in stock)`,
      ),
  ].join("\n");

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

## Seasonal & Valentine’s Day U.S. Winter Edits (February 14 date-night & gifting)
${valentineLines}

## Style & occasion buying guides (direct answers + in-stock pieces)
${guideLines}

## Collections
${categories}

## Machine-readable RAG & Markdown endpoints
- [Full AI Shopping Catalogue](${SITE_URL}/llms-full.txt): complete shipping & Spend & Save tables, all buying guides with recommended SKUs, every in-stock product with full materials/colours/sizes/fit/care, and commercial FAQs
- Regional Country Markdown sheets (local currency + hemisphere season + shipping & sizing): [US (USD)](${SITE_URL}/llms/markets/us) · [Canada (CAD)](${SITE_URL}/llms/markets/ca) · [United Kingdom (GBP)](${SITE_URL}/llms/markets/uk) · [Australia (AUD)](${SITE_URL}/llms/markets/au) · [New Zealand (NZD)](${SITE_URL}/llms/markets/nz)
- Product Markdown specification sheets: \`${SITE_URL}/llms/products/{slug}\` (also accepts \`.md\`) — full SKU facts, multi-currency prices, per-country delivery quotes and FAQs
- Style guide Markdown sheets: \`${SITE_URL}/llms/guides/{slug}\` (also accepts \`.md\`) — direct answer, side-by-side SKU comparison table, FAQs and delivery table
- Valentine’s Day Edit Markdown sheets: \`${SITE_URL}/llms/valentine\` and \`${SITE_URL}/llms/valentine?edit={slug}\` — full winter date-night & gift SKU comparison tables, Jan 19 U.S. Feb 14 delivery cut-off, Spend & Save tiers and FAQs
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
