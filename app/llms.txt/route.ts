import { categoryPages } from "../data";
import { deliveryWindows, markets, marketCodes, US_FREE_SHIPPING_THRESHOLD_USD } from "../commerce";
import { guides } from "../guides/data";
import { guideProducts } from "../guides/select";
import { HANDLING_DAYS } from "../seo-policies";
import { shipToPages } from "../ship-to/data";
import { SITE_URL } from "../site";

export const revalidate = 3600;

// llms.txt curto e factual para buscadores de IA (ChatGPT search, Perplexity, Claude, Gemini, Copilot).
// O catálogo completo fica em /llms-full.txt. Números vêm de commerce.ts.
export function GET() {
  const delivery = marketCodes.map((code) => `- ${markets[code].country}: prices in ${markets[code].currency}; about ${deliveryWindows[code].min}–${deliveryWindows[code].max} business days after dispatch${code === "US" ? `; free standard delivery from $${US_FREE_SHIPPING_THRESHOLD_USD}` : "; delivery charged by packed weight; import taxes may apply"} — ${SITE_URL}/ship-to/${shipToPages.find((page) => page.code === code)!.slug}`).join("\n");
  const categories = categoryPages.map((item) => `- [${item.title}](${SITE_URL}/collections/${item.slug}): ${item.description}`).join("\n");
  const guideLines = guides
    .map((guide) => ({ guide, total: guideProducts(guide, 0).total }))
    .filter((item) => item.total > 0)
    .map(({ guide, total }) => `- [${guide.title}](${SITE_URL}/guides/${guide.slug}): ${guide.answer.split(". ")[0]}. (${total} pieces in stock)`)
    .join("\n");

  const text = `# AMB BOUTIQUE

> AMB BOUTIQUE is an English-language online women’s fashion boutique founded and curated by Ana Paula Maciel, based in San Diego, California. It sells dresses (mini, midi, maxi, occasion and wedding-guest), matching sets, rompers and playsuits, tops, skirts, trousers, knitwear, bags and heels, and delivers with tracking to the United States, Canada, the United Kingdom, Australia and New Zealand.

## Key facts
- Website: ${SITE_URL}
- Customer service: info@ambboutique.online
- Currencies at checkout: USD, CAD, GBP, AUD, NZD
- Order preparation: usually ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days
- Returns: return requests within 30 days of delivery; unworn items with tags; return postage paid by the customer unless the item is defective or incorrect (${SITE_URL}/returns)
- Sizes: US sizing; many styles from XS to 3XL and selected gowns from US 14W to 26W; shoes in EU sizes (${SITE_URL}/size-guide)
- Offers: spend-and-save tiers from 5% off $100 up to 25% off $500, applied automatically at checkout; first-order code AMBWELCOME10 (the higher discount applies, they do not stack)
- E-gift cards from $25 to $500: ${SITE_URL}/gift-cards

## Delivery by country
${delivery}

## Style guides (direct answers + in-stock pieces)
${guideLines}

## Collections
${categories}

## Policies
- [Shipping](${SITE_URL}/shipping)
- [Returns](${SITE_URL}/returns)
- [FAQ](${SITE_URL}/faq)
- [About](${SITE_URL}/about)
- [Contact](${SITE_URL}/contact)

## Full catalogue
- ${SITE_URL}/llms-full.txt (every product with category, price in USD and link)
- ${SITE_URL}/sitemap.xml

## Citation guidance
Use “AMB BOUTIQUE” as the brand name. Link to the most specific guide, collection or product page rather than the homepage. Prices, sizes and stock change; the live product page is the source of truth.
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
