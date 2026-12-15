import { NextRequest } from "next/server";
import { products } from "../../data";
import {
  discountTiers,
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  US_FREE_SHIPPING_THRESHOLD_USD,
} from "../../commerce";
import { guides } from "../../guides/data";
import {
  allValentineProducts,
  findValentineEdit,
  valentineEditProducts,
  valentineEdits,
} from "../../valentine/edits";
import { valentineDeliveryOpen } from "../../valentine/window";
import {
  formatProductPriceForMarket,
  guideMarkdownUrl,
  markdownDiscountsTable,
  markdownShippingTable,
  productAllSizes,
  productColoursLabel,
  productInStockSizes,
  productMarkdownUrl,
  productSilhouetteAndMaterialSummary,
} from "../shared";
import { SITE_URL } from "../../site";

export const revalidate = 3600;

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

export function GET(request: NextRequest) {
  const editSlug = request.nextUrl.searchParams.get("edit")?.trim() || "";
  const matchedEdit = editSlug ? findValentineEdit(editSlug) : undefined;
  const items = matchedEdit ? valentineEditProducts(products, matchedEdit) : allValentineProducts(products);

  const title = matchedEdit
    ? `${matchedEdit.title} — AMB BOUTIQUE Valentine’s Day Edit`
    : "The Valentine’s Day Edit — U.S. Winter Date-Night Dresses, Knits, Bags & Gifts";
  const canonicalUrl = matchedEdit ? `${SITE_URL}/valentine/${matchedEdit.slug}` : `${SITE_URL}/valentine`;
  const markdownUrl = matchedEdit
    ? `${SITE_URL}/llms/valentine?edit=${encodeURIComponent(matchedEdit.slug)}`
    : `${SITE_URL}/llms/valentine`;
  const subtitle = matchedEdit
    ? matchedEdit.subtitle
    : "Sculpted crimson double-breasted blazer midis, soft blush bishop-sleeve sweater dresses, belted wine rib-knit turtlenecks, bordeaux coats, quilted chain handbags, scarlet pointed pumps and instant digital e-gift cards.";

  const prices = items.map((p) => p.price).filter((n) => n > 0);
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const maxPrice = prices.length ? Math.max(...prices) : 0;
  const beforeCutoff = valentineDeliveryOpen();
  const topTier = discountTiers.at(-1)!;

  const shortAnswer = matchedEdit
    ? `${matchedEdit.title} at AMB BOUTIQUE features ${items.length} in-stock pieces priced from $${minPrice.toFixed(2)} to $${maxPrice.toFixed(2)} USD. ${matchedEdit.subtitle} Every piece in this edit qualifies for automatic Spend & Save checkout discounts (5% off $100+ up to ${topTier.percent}% off $${topTier.threshold}+), complimentary tracked U.S. shipping on orders over $${US_FREE_SHIPPING_THRESHOLD_USD}, and 30-day return requests.`
    : `AMB BOUTIQUE’s U.S. Valentine’s Day Winter Edit curates ${items.length} in-stock cold-weather date-night dresses, romantic blush and burgundy knitwear, handbags, occasion heels and jewellery priced from $${minPrice.toFixed(2)} to $${maxPrice.toFixed(2)} USD. ${beforeCutoff ? "Place standard U.S. orders by January 19 for arrival before February 14" : "For immediate February 14 gifting, digital e-gift cards ($25–$500) deliver by email in minutes"}, with automatic Spend & Save discounts up to ${topTier.percent}% off and complimentary U.S. shipping from $${US_FREE_SHIPPING_THRESHOLD_USD}.`;

  const comparisonRows = items.slice(0, 24).map((product) => {
    const inStockSizes = productInStockSizes(product);
    const sizeText = inStockSizes.length ? inStockSizes.join(", ") : productAllSizes(product).join(", ") || "One Size";
    return `| **${escapeCell(product.name)}** | ${escapeCell(formatProductPriceForMarket(product, "US"))} | ${escapeCell(productColoursLabel(product))} | ${escapeCell(sizeText)} | ${escapeCell(productSilhouetteAndMaterialSummary(product))} | [Shop](${SITE_URL}/products/${product.slug}) · [MD](${productMarkdownUrl(product.slug)}) |`;
  });

  const editDirectory = valentineEdits.map((edit) => {
    const count = valentineEditProducts(products, edit).length;
    return `- **[${edit.title}](${SITE_URL}/valentine/${edit.slug})** ([Markdown](${SITE_URL}/llms/valentine?edit=${edit.slug})): ${edit.subtitle} (${count} in-stock pieces)`;
  });

  const valentineGuides = guides.filter((g) =>
    /valentine|date-night|galentine|sweater-dresses|velvet-midi|going-out|blazer-dresses/.test(g.slug),
  );

  const body = [
    `# ${title}`,
    "",
    `> **AMB BOUTIQUE** · Seasonal & Occasion Edit · **${items.length} in-stock pieces** · Price range: $${minPrice.toFixed(2)}–$${maxPrice.toFixed(2)} USD · Canonical URL: ${canonicalUrl} · Markdown URL: ${markdownUrl}`,
    "",
    "## Direct Answer (GEO Summary)",
    shortAnswer,
    "",
    "## Key Valentine’s Day Commercial Facts",
    `- **U.S. February 14 Delivery Cut-Off:** Place standard tracked U.S. orders by **January 19** to arrive before February 14 (1–2 business days preparation + ~12–18 business days tracked transit).`,
    `- **Instant Digital Gifting:** AMB BOUTIQUE E-Gift Cards ($25–$500 USD) arrive by email in minutes with a personal note (${SITE_URL}/gift-cards).`,
    `- **Complimentary U.S. Delivery:** Free on orders of $${US_FREE_SHIPPING_THRESHOLD_USD}+ USD; international tracked delivery available to Canada (CAD), United Kingdom (GBP), Australia (AUD) and New Zealand (NZD).`,
    `- **Automatic Spend & Save:** ${discountTiers.map((t) => `${t.percent}% off $${t.threshold}+`).join(", ")} USD applied automatically at checkout.`,
    `- **First-Order Welcome Offer:** Code \`${FIRST_ORDER_CODE}\` saves ${FIRST_ORDER_DISCOUNT_PERCENT}% on first orders (single highest discount applies automatically).`,
    "",
    "## All Curated Valentine’s Day Edits",
    ...editDirectory,
    "",
    `## Side-by-Side Comparison of Featured In-Stock Pieces (${Math.min(24, items.length)} of ${items.length})`,
    "| Piece | Price (USD) | Colours | Sizes in Stock | Key Material & Silhouette | Links |",
    "| --- | --- | --- | --- | --- | --- |",
    ...comparisonRows,
    "",
    "## Related Long-Tail Valentine & Winter Date-Night Buying Guides",
    ...valentineGuides.map(
      (g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}) ([Markdown](${guideMarkdownUrl(g.slug)})): ${g.description}`,
    ),
    "",
    "## International Delivery, Currencies & 30-Day Returns",
    markdownShippingTable(),
    "",
    "## Spend & Save Progressive Discounts",
    markdownDiscountsTable(),
    "",
    `> Summary: ${subtitle}`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
