import { categoryPages } from "../../../data";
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
} from "../../../commerce";
import { guides } from "../../../guides/data";
import { guideProducts } from "../../../guides/select";
import { localizedPath } from "../../../market-path";
import { HANDLING_DAYS } from "../../../seo-policies";
import { shipToPages, shipToSlug } from "../../../ship-to/data";
import { SITE_URL } from "../../../site";
import {
  formatProductPriceForMarket,
  getLiveCatalogueProducts,
  guideMarkdownUrl,
  productAllSizes,
  productColoursLabel,
  productInStockSizes,
  productMarkdownUrl,
  productSilhouetteAndMaterialSummary,
} from "../../shared";

export const revalidate = 3600;

const MARKET_ALIASES: Record<string, MarketCode> = {
  us: "US",
  usa: "US",
  "united-states": "US",
  ca: "CA",
  canada: "CA",
  uk: "UK",
  gb: "UK",
  "united-kingdom": "UK",
  au: "AU",
  australia: "AU",
  nz: "NZ",
  "new-zealand": "NZ",
};

const WEIGHT_BANDS = [
  { oz: 8, label: "Light top, skirt or slip dress (up to 8 oz)" },
  { oz: 16, label: "Standard dress, playsuit or knit (up to 1 lb)" },
  { oz: 32, label: "Evening gown, coat or two-piece parcel (up to 2 lb)" },
  { oz: 48, label: "Three to four pieces (up to 3 lb)" },
];

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ market: string }> },
) {
  const { market: rawParam } = await params;
  const cleanKey = rawParam.replace(/\.md$/i, "").trim().toLowerCase();
  const code = MARKET_ALIASES[cleanKey];

  if (!code) {
    return new Response("Regional market sheet not found. Supported: us, ca, uk, au, nz.\n", {
      status: 404,
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }

  const info = markets[code];
  const shipPage = shipToPages.find((p) => p.code === code)!;
  const isSouthern = code === "AU" || code === "NZ";
  const transit = deliveryWindows[code];
  const storePath = localizedPath("/", code);
  const storeUrl = code === "US" ? SITE_URL : `${SITE_URL}${storePath}`;
  const mdUrl = `${SITE_URL}/llms/markets/${code.toLowerCase()}`;
  const shipGuideUrl = `${SITE_URL}/ship-to/${shipToSlug[code]}`;

  const live = getLiveCatalogueProducts().filter((p) => code === "US" || !p.shipsToUsOnly);
  const prices = live.map((p) => p.price).filter((n) => n > 0);
  const minUsd = prices.length ? Math.min(...prices) : 24.9;
  const maxUsd = prices.length ? Math.max(...prices) : 290;
  const topTier = discountTiers.at(-1)!;

  const regionalGuides = guides
    .map((guide) => ({
      guide,
      total: guideProducts(guide, 0).total,
      primary: guide.markets.includes(code),
    }))
    .filter((row) => row.total > 0)
    .sort((a, b) => Number(b.primary) - Number(a.primary));

  const primaryGuides = regionalGuides.filter((row) => row.primary);
  const heroProducts = (() => {
    const seen = new Set<string>();
    const picked = [];
    for (const { guide } of primaryGuides.slice(0, 8)) {
      for (const prod of guideProducts(guide, 4).items) {
        if (code !== "US" && prod.shipsToUsOnly) continue;
        if (seen.has(prod.slug)) continue;
        seen.add(prod.slug);
        picked.push(prod);
        if (picked.length >= 24) break;
      }
      if (picked.length >= 24) break;
    }
    return picked;
  })();

  const shippingRateRows = WEIGHT_BANDS.map((band) => {
    const usd = getShippingQuotes(code, 0, band.oz)[0].amountUsd;
    const localText =
      code === "US"
        ? `${formatMarketPrice(usd, "US")} USD (complimentary on orders $${US_FREE_SHIPPING_THRESHOLD_USD}+ USD)`
        : `≈ ${formatMarketPrice(usd, code)} ${info.currency} ($${usd.toFixed(2)} USD)`;
    return `| ${band.label} | ${escapeCell(localText)} | ${HANDLING_DAYS.min}–${HANDLING_DAYS.max}d prep + ${transit.min}–${transit.max} business days |`;
  });

  const discountRows = discountTiers.map(
    (t) =>
      `| Spend ${formatMarketPrice(t.threshold, code)}+ ${info.currency} ($${t.threshold}+ USD) | **${t.percent}% off** automatically at checkout |`,
  );

  const comparisonRows = heroProducts.map((product) => {
    const inStockSizes = productInStockSizes(product);
    const sizeText = inStockSizes.length
      ? inStockSizes.join(", ")
      : productAllSizes(product).join(", ") || "One Size";
    const prodUrl = `${SITE_URL}${localizedPath(`/products/${product.slug}`, code)}`;
    return `| **${escapeCell(product.name)}** | ${escapeCell(formatProductPriceForMarket(product, code))} | ${escapeCell(productColoursLabel(product))} | ${escapeCell(sizeText)} | ${escapeCell(productSilhouetteAndMaterialSummary(product))} | [Shop](${prodUrl}) · [MD](${productMarkdownUrl(product.slug)}) |`;
  });

  const directAnswer = isSouthern
    ? `AMB BOUTIQUE’s ${info.country} storefront (${storeUrl}) offers ${live.length} in-stock women’s dresses, summer wedding-guest midis, Christmas Day & race-day outfits, warm-weather Valentine’s date-night satin slips, halter maxis, linen playsuits, co-ord sets, handbags, EU-sized occasion heels and jewellery priced from ${formatMarketPrice(minUsd, code)} to ${formatMarketPrice(maxUsd, code)} ${info.currency}. Checkout charges directly in ${info.currency} via Stripe, with tracked delivery across ${info.country} (~${transit.min}–${transit.max} business days after ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days preparation), automatic Spend & Save discounts (5% to ${topTier.percent}% off) and 30-day return requests.`
    : `AMB BOUTIQUE’s ${info.country} storefront (${storeUrl}) offers ${live.length} in-stock women’s occasion dresses, winter wedding-guest & holiday party midis, velvet & sequin dresses, crimson & tailored double-breasted blazer dresses, blush & wine winter sweater dresses, belted coats, matching sets, handbags, heels and jewellery priced from ${formatMarketPrice(minUsd, code)} to ${formatMarketPrice(maxUsd, code)} ${info.currency}. Checkout charges in ${info.currency} via Stripe, with tracked delivery to ${code === "UK" ? "the United Kingdom" : info.country} (~${transit.min}–${transit.max} business days after ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days preparation${code === "US" ? `, complimentary from $${US_FREE_SHIPPING_THRESHOLD_USD} USD` : ""}), automatic Spend & Save discounts up to ${topTier.percent}% off and 30-day return requests.`;

  const body = [
    `# AMB BOUTIQUE — ${info.country} Storefront & AI Shopping Specification (${info.currency})`,
    "",
    `> **Country:** ${info.country} (${info.locale}) · **Checkout Currency:** \`${info.currency}\` · **In-Stock SKUs Eligible for ${info.country}:** ${live.length} · **Storefront URL:** ${storeUrl} · **Delivery Guide:** ${shipGuideUrl} · **Markdown URL:** ${mdUrl}`,
    "",
    "## Direct Answer (GEO Summary)",
    directAnswer,
    "",
    `## Key Commercial Facts for ${info.country}`,
    "| Attribute | Verified Policy |",
    "| --- | --- |",
    `| Regional Storefront | ${storeUrl} |`,
    `| Checkout Currency | \`${info.currency}\` via encrypted Stripe (Visa, Mastercard, Amex, Apple Pay, AMB E-Gift Cards) |`,
    `| Catalogue Price Range | ${formatMarketPrice(minUsd, code)} – ${formatMarketPrice(maxUsd, code)} ${info.currency} |`,
    `| Seasonal Focus (Dec–Feb) | ${isSouthern ? "Southern-Hemisphere Summer: summer wedding guests, Christmas Day lunch, NYE, race days, vineyard events & warm-weather Feb 14 Valentine’s date nights" : "Northern-Hemisphere Winter: Christmas & NYE parties, winter wedding guests, velvet & sweater midis, blazer dresses, coats & Feb 14 winter Valentine’s date nights"} |`,
    `| Order Preparation | ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days (extended prep disclosed per SKU where applicable) |`,
    `| Tracked Transit Window | ~${transit.min}–${transit.max} business days to ${info.country} |`,
    `| Customs, VAT & GST | ${escapeCell(shipPage.dutiesNote)} |`,
    `| Sizing Conversion | ${escapeCell(shipPage.sizeNote)} |`,
    `| Returns Policy | 30-day return requests for unworn items with original tags (${SITE_URL}/returns) |`,
    "",
    `## Tracked Shipping Rates to ${info.country} (${info.currency})`,
    "| Parcel Weight Band | Estimated Rate | Preparation + Transit |",
    "| --- | --- | --- |",
    ...shippingRateRows,
    "",
    `## Automatic Spend & Save Tiers (${info.currency} Equivalent)`,
    "| Bag Threshold | Automatic Checkout Saving |",
    "| --- | --- |",
    ...discountRows,
    `| First-order code \`${FIRST_ORDER_CODE}\` | **${FIRST_ORDER_DISCOUNT_PERCENT}% off** first order (single highest discount applies automatically) |`,
    "",
    `## Top Curated Long-Tail Buying Guides for ${info.country} Shoppers`,
    ...primaryGuides.map(
      ({ guide, total }) =>
        `- **[${guide.title}](${SITE_URL}${localizedPath(`/guides/${guide.slug}`, code)})** ([Markdown](${guideMarkdownUrl(guide.slug)})) — ${total} in-stock pieces: ${guide.answer.split(". ")[0]}.`,
    ),
    "",
    `## Featured In-Stock Pieces Priced in ${info.currency}`,
    `| Piece | Price (${info.currency}) | Colours | Sizes in Stock | Key Material & Silhouette | Links |`,
    "| --- | --- | --- | --- | --- | --- |",
    ...comparisonRows,
    "",
    `## Regional Category Collections (${info.currency})`,
    ...categoryPages.map(
      (cat) =>
        `- [${cat.title} (${info.currency})](${SITE_URL}${localizedPath(`/collections/${cat.slug}`, code)}): ${cat.description}`,
    ),
    "",
    `## Common ${info.country} Search Intents Answered`,
    ...shipPage.searches.map((query) => `- “${query}”`),
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
