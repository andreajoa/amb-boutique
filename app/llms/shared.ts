import { categoryPages, products, type Product } from "../data";
import {
  deliveryWindows,
  discountTiers,
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  formatMarketPrice,
  getShippingQuotes,
  markets,
  marketCodes,
  US_FREE_SHIPPING_THRESHOLD_USD,
  type MarketCode,
} from "../commerce";
import { analyzeGarment, OCCASION_OPTIONS } from "../fit-engine";
import { guides, type Guide } from "../guides/data";
import { formatReviewed, guideProducts } from "../guides/select";
import { countryMarkets, localizedPath } from "../market-path";
import { getPreparationNotice } from "../product-fulfillment";
import { resolveCustomerDeliveryWindow, type ProductDeliveryWindows } from "../product-delivery-shared";
import { stockForSize } from "../product-inventory";
import { hasPriceRange, productPrice } from "../product-pricing";
import { productFaqs } from "../products/[slug]/product-seo";
import { HANDLING_DAYS } from "../seo-policies";
import { shipToSlug } from "../ship-to/data";
import { SITE_URL } from "../site";

export function cleanText(value?: string): string {
  return (value || "").replace(/\s+/g, " ").trim();
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

export function isLiveProduct(product: Product): boolean {
  return typeof product.stock === "number" && product.stock > 0 && Boolean(product.images?.length);
}

export function productAllSizes(product: Product): string[] {
  const raw = product.shoeVariants?.length
    ? [...new Set(product.shoeVariants.flatMap((variant) => variant.sizes))]
    : product.sizes || [];
  return raw.map((size) => size.trim()).filter(Boolean);
}

export function productInStockSizes(product: Product): string[] {
  if (product.shoeVariants?.length) {
    const available = new Set<string>();
    for (const variant of product.shoeVariants) {
      if (variant.stock <= 0) continue;
      for (const rawSize of variant.sizes) {
        const size = rawSize.trim();
        if (!size) continue;
        const count = stockForSize({ slug: product.slug, stock: variant.stock }, size);
        if (count === undefined || count > 0) available.add(size);
      }
    }
    return [...available];
  }

  const all = productAllSizes(product);
  if (!all.length) return typeof product.stock === "number" && product.stock <= 0 ? [] : ["One Size"];
  return all.filter((size) => {
    const count = stockForSize({ slug: product.slug, stock: product.stock }, size);
    return count === undefined ? (product.stock ?? 1) > 0 : count > 0;
  });
}

export function productHeelHeightsCm(product: Product): number[] {
  if (product.shoeVariants?.length) {
    return [...new Set(product.shoeVariants.map((variant) => variant.heelHeightCm))].sort((a, b) => a - b);
  }
  return product.heelHeightCm ? [product.heelHeightCm] : [];
}

export function productPriceRangeUsd(product: Product): { min: number; max: number } {
  if (product.sizePrices) {
    const valid = Object.values(product.sizePrices).filter((price) => typeof price === "number" && Number.isFinite(price) && price > 0);
    if (valid.length) {
      return { min: Math.min(...valid), max: Math.max(...valid) };
    }
  }
  const base = (() => {
    try {
      return productPrice(product);
    } catch {
      return product.price;
    }
  })();
  return { min: base > 0 ? base : 0, max: base > 0 ? base : 0 };
}

export function formatProductPriceForMarket(product: Product, market: MarketCode = "US"): string {
  const { min, max } = productPriceRangeUsd(product);
  if (!(min > 0)) return "Unavailable";
  const code = markets[market].currency;
  if (!hasPriceRange(product) || min === max) {
    return `${formatMarketPrice(min, market)} ${code}`;
  }
  return `${formatMarketPrice(min, market)}–${formatMarketPrice(max, market)} ${code}`;
}

export function productColoursLabel(product: Product): string {
  const names = (product.colorNames || []).map((name) => name.trim()).filter(Boolean);
  return names.length ? names.join(", ") : "As pictured";
}

const SILHOUETTE_LABELS: Record<ReturnType<typeof analyzeGarment>["silhouette"], string> = {
  fitted: "Fitted silhouette",
  tailored: "Tailored silhouette",
  wrap: "Wrap / waist-defined silhouette",
  "a-line": "A-line flared silhouette",
  relaxed: "Relaxed fluid silhouette",
};

const STRETCH_LABELS: Record<ReturnType<typeof analyzeGarment>["stretch"], string> = {
  "non-stretch": "structured weave",
  subtle: "subtle give",
  stretch: "stretch comfort",
};

function primaryMaterialClause(materials?: string): string {
  const full = cleanText(materials);
  if (!full) return "";
  const firstSentence = full.split(/(?<=[.!?])\s+/)[0] || full;
  return firstSentence.replace(/[.!?]+$/, "");
}

export function productSilhouetteAndMaterialSummary(product: Product): string {
  const materialClause = primaryMaterialClause(product.materials);
  if (product.category === "Shoes") {
    const heels = productHeelHeightsCm(product);
    const heelPart = heels.length ? `${heels.join(" / ")} cm heel` : "";
    return [product.subcategory || "Occasion footwear", heelPart, materialClause].filter(Boolean).join(" · ");
  }
  if (product.category === "Bags" || product.category === "Accessories") {
    return [product.subcategory || `Women’s ${product.category.toLowerCase()}`, materialClause].filter(Boolean).join(" · ");
  }
  const analysis = analyzeGarment(product);
  const lengthPart = ["mini", "midi", "maxi", "jumpsuit"].includes(analysis.lengthType) ? `${analysis.lengthType} length` : "";
  const parts = [
    SILHOUETTE_LABELS[analysis.silhouette],
    lengthPart,
    STRETCH_LABELS[analysis.stretch],
    materialClause,
  ].filter(Boolean);
  return parts.join(" · ");
}

export function productFitAndOccasionNote(product: Product): string {
  const matchedGuides = guides.filter((guide) => guide.match(product));
  const guideNames = matchedGuides.slice(0, 4).map((guide) => guide.title);
  const prep = getPreparationNotice(product);

  if (product.category === "Shoes") {
    const heels = productHeelHeightsCm(product);
    const parts = [
      "Listed in EU shoe sizes (convert from US, UK, AU or NZ sizes via the AMB BOUTIQUE Shoe Size Guide).",
      heels.length ? `Offered in ${heels.join(" cm and ")} cm heel height${heels.length > 1 ? "s" : ""}.` : "",
      guideNames.length ? `Featured in: ${guideNames.join("; ")}.` : "",
      prep || "",
    ].filter(Boolean);
    return parts.join(" ");
  }

  if (product.category === "Bags" || product.category === "Accessories") {
    const parts = [
      `One-size ${product.category.toLowerCase()} piece curated to finish day-to-evening outfits.`,
      guideNames.length ? `Featured in: ${guideNames.join("; ")}.` : "",
      prep || "",
    ].filter(Boolean);
    return parts.join(" ");
  }

  const analysis = analyzeGarment(product);
  const occasionLabels = analysis.occasions
    .map((key) => OCCASION_OPTIONS.find((opt) => opt.key === key)?.label)
    .filter((label): label is string => Boolean(label));

  let fitSentence = "Clean tailored drape designed to sit true to US sizing.";
  if (analysis.silhouette === "fitted" && analysis.stretch === "non-stretch") {
    fitSentence = "Structured fitted cut with minimal stretch — compare bust, waist and hip measurements if between sizes.";
  } else if (analysis.silhouette === "wrap") {
    fitSentence = "Waist-cinching wrap or belted cut that adjusts cleanly across the torso.";
  } else if (analysis.silhouette === "a-line") {
    fitSentence = "Shaped bodice with an A-line skirt that skims comfortably over the hips.";
  } else if (analysis.stretch === "stretch") {
    fitSentence = "Flexible stretch knit/fabric with comfortable recovery, true to US size.";
  } else if (analysis.silhouette === "relaxed") {
    fitSentence = "Relaxed, easy-drape cut designed for breathable movement.";
  }

  const featurePart = analysis.features.length ? `Design details: ${analysis.features.join(", ")}.` : "";
  const occasionPart = occasionLabels.length ? `Occasions: ${occasionLabels.join(", ")}.` : "";
  const guidePart = guideNames.length ? `Curated in Style Guides: ${guideNames.join("; ")}.` : "";
  const measurementPart = product.garmentMeasurements && Object.keys(product.garmentMeasurements).length
    ? "Includes garment-specific bust/waist/hip measurements in the Size Finder."
    : "";

  return [fitSentence, featurePart, occasionPart, guidePart, measurementPart, prep || ""].filter(Boolean).join(" ");
}

export function productMarkdownUrl(slug: string): string {
  return `${SITE_URL}/llms/products/${slug}`;
}

export function guideMarkdownUrl(slug: string): string {
  return `${SITE_URL}/llms/guides/${slug}`;
}

export function markdownShippingTable(): string {
  const header = [
    "| Country | Storefront | Currency | Order Preparation | Tracked Transit | Standard Delivery Rate | Customs & Import Taxes | Returns |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  const rows = marketCodes.map((code) => {
    const market = markets[code];
    const window = deliveryWindows[code];
    const lightestUsd = getShippingQuotes(code, 0, 8)[0].amountUsd;
    const heaviestUsd = getShippingQuotes(code, 0, 64)[0].amountUsd;
    const storeUrl = `${SITE_URL}${localizedPath("/", code)}`;
    const shipGuideUrl = `${SITE_URL}/ship-to/${shipToSlug[code]}`;
    const rate = code === "US"
      ? `Free from $${US_FREE_SHIPPING_THRESHOLD_USD} USD; under $${US_FREE_SHIPPING_THRESHOLD_USD} from $9.95 to $17.95 USD by parcel weight`
      : `${formatMarketPrice(lightestUsd, code)}–${formatMarketPrice(heaviestUsd, code)} ${market.currency} ($${lightestUsd.toFixed(2)}–$${heaviestUsd.toFixed(2)} USD) by packed weight (8–64 oz)`;
    const duties = code === "US"
      ? "No import duties (domestic U.S. delivery)"
      : "Import VAT/GST/HST, duties & carrier fees may apply on arrival";
    return `| ${market.country} ([shipping guide](${shipGuideUrl})) | ${storeUrl} | ${market.currency} | ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days | ${window.min}–${window.max} business days | ${escapeCell(rate)} | ${escapeCell(duties)} | 30-day return requests ([policy](${SITE_URL}/returns)) |`;
  });
  return [...header, ...rows].join("\n");
}

export function markdownDiscountsTable(): string {
  const tierRows = discountTiers.map(
    (tier) => `| Spend $${tier.threshold}+ USD (or local currency equivalent) | Automatic **${tier.percent}% off** at checkout | Applied automatically — no code needed |`,
  );
  return [
    "| Offer / Tier | Discount | How It Applies |",
    "| --- | --- | --- |",
    ...tierRows,
    `| First-order welcome code \`${FIRST_ORDER_CODE}\` | **${FIRST_ORDER_DISCOUNT_PERCENT}% off** first order | Enter \`${FIRST_ORDER_CODE}\` at checkout; does not stack with Spend & Save (checkout automatically applies whichever single discount is higher) |`,
    `| Digital E-Gift Cards | $25 to $500 USD | Delivered by email in minutes, redeemable at checkout (${SITE_URL}/gift-cards) |`,
  ].join("\n");
}

export function markdownCommercialFaq(): string {
  const faqs: Array<{ q: string; a: string }> = [
    {
      q: "Which countries and currencies does AMB BOUTIQUE support?",
      a: `AMB BOUTIQUE ships with tracking to the United States (${SITE_URL}), Canada (${SITE_URL}/ca), the United Kingdom (${SITE_URL}/uk), Australia (${SITE_URL}/au) and New Zealand (${SITE_URL}/nz). Shoppers can browse and pay at checkout in USD, CAD, GBP, AUD or NZD.`,
    },
    {
      q: "How long do order preparation and tracked delivery take?",
      a: `In-stock orders are normally prepared within ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days (excluding weekends and U.S. holidays). After dispatch, estimated tracked transit is ${deliveryWindows.US.min}–${deliveryWindows.US.max} business days to the United States and Canada, ${deliveryWindows.UK.min}–${deliveryWindows.UK.max} business days to the United Kingdom, and ${deliveryWindows.AU.min}–${deliveryWindows.AU.max} business days to Australia and New Zealand. Selected pieces have supplier-linked or extended-preparation windows shown directly on their product page.`,
    },
    {
      q: "Is shipping free, and will I pay customs duties or import taxes?",
      a: `Standard U.S. shipping is complimentary on merchandise orders of $${US_FREE_SHIPPING_THRESHOLD_USD} USD or more (otherwise $9.95–$17.95 USD by parcel weight) with no import duties. International shipping to Canada, the UK, Australia and New Zealand is calculated at checkout by destination and packed weight. International customers are responsible for any import GST/HST/VAT, customs duties or carrier brokerage fees charged on arrival unless checkout expressly states they are included.`,
    },
    {
      q: "How does AMB BOUTIQUE sizing convert across US, CA, UK, AU, NZ and EU?",
      a: `Apparel uses US sizing (many styles run XS–3XL or numeric US 2–16, and selected formal gowns extend from US 14W to 26W). Canadian sizing matches US sizing; for UK, Australian and New Zealand women's sizes, add 4 to the US number as a starting guide (e.g., US 4 ≈ UK/AU/NZ 8, US 8 ≈ UK/AU/NZ 12, US 18W ≈ UK/AU/NZ 22). Shoes are listed in EU sizes with a conversion table at ${SITE_URL}/size-guide#shoes. Every apparel product page also includes a Dynamic Size Finder based on silhouette, stretch and garment measurements (${SITE_URL}/size-guide).`,
    },
    {
      q: "How do Spend & Save discounts and promo codes work?",
      a: `Spend & Save tiers apply automatically in the bag and at checkout: 5% off $100+, 10% off $200+, 15% off $300+, 20% off $400+ and 25% off $500+ USD (or currency equivalent). New shoppers can also enter code ${FIRST_ORDER_CODE} for ${FIRST_ORDER_DISCOUNT_PERCENT}% off their first order. Discounts do not stack — checkout automatically applies whichever single offer gives the larger saving.`,
    },
    {
      q: "What is the return and exchange policy?",
      a: `Customers may request a return within 30 days of delivery for unworn, unwashed, unaltered items with original tags and packaging intact. Returns must be authorized first by emailing info@ambboutique.online with the order number. Unless the item arrived defective or incorrect, original shipping fees and return postage are paid by the customer. Final sale items, digital gift cards and opened hygiene-sensitive items are non-returnable (${SITE_URL}/returns).`,
    },
    {
      q: "Which payment methods are accepted at checkout?",
      a: "Checkout is encrypted and powered by Stripe, accepting major credit and debit cards (Visa, Mastercard, American Express), Apple Pay, Google Pay where supported, and AMB BOUTIQUE digital e-gift cards.",
    },
  ];

  return faqs.map((item) => `### ${item.q}\n${item.a}`).join("\n\n");
}

export function renderProductMarkdown(product: Product, deliveryWindowsMap?: ProductDeliveryWindows): string {
  const { min: minUsd, max: maxUsd } = productPriceRangeUsd(product);
  const priceUsd = minUsd > 0 ? minUsd : product.price;
  const allSizes = productAllSizes(product);
  const inStockSizes = productInStockSizes(product);
  const inStock = typeof product.stock === "number" ? product.stock > 0 && inStockSizes.length > 0 : inStockSizes.length > 0;
  const colours = productColoursLabel(product);
  const materials = cleanText(product.materials) || "Contemporary women’s construction; refer to attached garment care label.";
  const care = cleanText(product.care) || "Follow the care label attached to the item to preserve colour, shape and finish.";
  const prepNotice = getPreparationNotice(product);
  const canonicalUrl = `${SITE_URL}/products/${product.slug}`;
  const mdUrl = productMarkdownUrl(product.slug);
  const categoryPage = categoryPages.find((page) => page.name === product.category && page.subcategory === product.subcategory)
    || categoryPages.find((page) => page.name === product.category && !page.subcategory);
  const matchedGuides = guides.filter((guide) => guide.match(product));
  const heels = productHeelHeightsCm(product);

  const regionalUrls = product.shipsToUsOnly
    ? `US only: ${canonicalUrl}`
    : [
      `US (USD): ${canonicalUrl}`,
      ...countryMarkets.map((code) => `${code} (${markets[code].currency}): ${SITE_URL}${localizedPath(`/products/${product.slug}`, code)}`),
    ].join(" · ");

  const currencyPrices = (product.shipsToUsOnly ? (["US"] as const) : marketCodes)
    .map((code) => `${formatProductPriceForMarket(product, code)}`)
    .join(" · ");

  const sizePriceRows = hasPriceRange(product) && product.sizePrices
    ? [
      "",
      "### Price by Size",
      "| Size | Price (USD) | Availability |",
      "| --- | --- | --- |",
      ...allSizes.map((size) => {
        const sizePrice = product.sizePrices?.[size] ?? priceUsd;
        const sizeInStock = inStockSizes.includes(size);
        return `| ${escapeCell(size)} | $${sizePrice.toFixed(2)} USD | ${sizeInStock ? "In stock" : "Sold out"} |`;
      }),
    ].join("\n")
    : "";

  const measurementRows = product.garmentMeasurements && Object.keys(product.garmentMeasurements).length
    ? [
      "",
      "## Garment Measurements (inches)",
      "| Size | Bust (in) | Waist (in) | Hip (in) |",
      "| --- | --- | --- | --- |",
      ...Object.entries(product.garmentMeasurements).map(([size, m]) => (
        `| ${escapeCell(size)} | ${m.bust ? `${m.bust}"` : "—"} | ${m.waist ? `${m.waist}"` : "—"} | ${m.hip ? `${m.hip}"` : "—"} |`
      )),
    ].join("\n")
    : "";

  const servedMarkets: ReadonlyArray<MarketCode> = product.shipsToUsOnly ? ["US"] : marketCodes;
  const deliveryTable = [
    "| Destination | Currency | Price | Estimated Delivery | Tracked Shipping Rate | Duties & Taxes |",
    "| --- | --- | --- | --- | --- | --- |",
    ...servedMarkets.map((code) => {
      const resolved = resolveCustomerDeliveryWindow(code, deliveryWindowsMap?.[code]);
      const timing = resolved.isSupplierLinked
        ? `${resolved.windowLabel}${resolved.prepMin > 0 ? ` (includes ${resolved.prepMin}d prep)` : ""}`
        : `${resolved.prepMin > 0 ? `${resolved.prepMin}d prep + ` : `${HANDLING_DAYS.min}–${HANDLING_DAYS.max}d prep + `}${resolved.transitMin}–${resolved.transitMax} business days`;
      const quote = getShippingQuotes(code, priceUsd > 0 ? priceUsd : 50, product.weightOz || 12)[0];
      const shipCost = code === "US"
        ? quote.amountUsd === 0
          ? `Complimentary (orders $${US_FREE_SHIPPING_THRESHOLD_USD}+ USD)`
          : `${formatMarketPrice(quote.amountUsd, "US")} USD (free on orders $${US_FREE_SHIPPING_THRESHOLD_USD}+ USD)`
        : `${formatMarketPrice(quote.amountUsd, code)} ${markets[code].currency} ($${quote.amountUsd.toFixed(2)} USD)`;
      const duties = code === "US" ? "None" : "Import taxes/duties may apply";
      return `| ${markets[code].country} | ${markets[code].currency} | ${escapeCell(formatProductPriceForMarket(product, code))} | ${escapeCell(timing)} | ${escapeCell(shipCost)} | ${duties} |`;
    }),
  ].join("\n");

  const usDelivery = resolveCustomerDeliveryWindow("US", deliveryWindowsMap?.US);
  const faqs = productFaqs(product, "US", usDelivery, prepNotice, priceUsd > 0 ? priceUsd : 50);

  return [
    `# ${product.name}`,
    "",
    `> **AMB BOUTIQUE** · Women’s ${product.category}${product.subcategory ? ` (${product.subcategory})` : ""} · ${inStock ? "In Stock" : "Out of Stock"} · ${minUsd > 0 ? (minUsd === maxUsd ? `$${minUsd.toFixed(2)} USD` : `$${minUsd.toFixed(2)}–$${maxUsd.toFixed(2)} USD`) : "Unavailable"} · Canonical page: ${canonicalUrl}`,
    "",
    "## Key Product Facts",
    "| Attribute | Details |",
    "| --- | --- |",
    `| Brand | ${escapeCell(product.vendor || "AMB BOUTIQUE")} |`,
    `| SKU | \`AMB-${product.slug.toUpperCase()}\` |`,
    `| Category | Women’s ${escapeCell(product.category)}${product.subcategory ? ` · ${escapeCell(product.subcategory)}` : ""}${categoryPage ? ` ([${categoryPage.title}](${SITE_URL}/collections/${categoryPage.slug}))` : ""} |`,
    `| Availability | ${inStock ? `In stock (${inStockSizes.length ? `sizes: ${inStockSizes.join(", ")}` : "available to order"})` : "Currently sold out"} |`,
    `| Price by Market Currency | ${escapeCell(currencyPrices)} |`,
    ...(product.compareAt && product.compareAt > priceUsd ? [`| Compare-At Price | $${product.compareAt.toFixed(2)} USD |`] : []),
    `| Colour(s) | ${escapeCell(colours)} |`,
    `| Complete Size Grade | ${allSizes.length ? escapeCell(allSizes.join(", ")) : "One Size"}${product.category === "Shoes" ? " (EU shoe sizing)" : " (US sizing)"} |`,
    `| Sizes Currently in Stock | ${inStockSizes.length ? escapeCell(inStockSizes.join(", ")) : "None"} |`,
    ...(heels.length ? [`| Heel Height Options | ${heels.map((h) => `${h} cm`).join(", ")} |`] : []),
    `| Materials | ${escapeCell(materials)} |`,
    `| Care Instructions | ${escapeCell(care)} |`,
    `| Silhouette & Fit Summary | ${escapeCell(productSilhouetteAndMaterialSummary(product))} |`,
    `| Fulfilment & Preparation | ${escapeCell(prepNotice || `Standard preparation: ${HANDLING_DAYS.min}–${HANDLING_DAYS.max} business days before tracked dispatch`)} |`,
    `| Shipping Regions | ${product.shipsToUsOnly ? "United States only" : "United States, Canada, United Kingdom, Australia, New Zealand"} |`,
    `| Return Policy | 30-day return requests for unworn items with original tags (${SITE_URL}/returns) |`,
    `| Regional Store URLs | ${escapeCell(regionalUrls)} |`,
    `| Markdown Specification URL | ${mdUrl} |`,
    sizePriceRows,
    "",
    "## Description & Styling Notes",
    cleanText(product.description) || `${product.name} is a contemporary women’s ${product.category.toLowerCase()} piece curated by AMB BOUTIQUE.`,
    "",
    `**Fit & Occasion Guidance:** ${productFitAndOccasionNote(product)}`,
    measurementRows,
    ...(matchedGuides.length
      ? [
        "",
        "## Featured in Style & Occasion Buying Guides",
        ...matchedGuides.map((guide) => `- [${guide.title}](${SITE_URL}/guides/${guide.slug}) ([Markdown](${guideMarkdownUrl(guide.slug)})): ${guide.answer.split(". ")[0]}.`),
      ]
      : []),
    "",
    "## International Pricing & Tracked Delivery",
    deliveryTable,
    "",
    "## Checkout Offers",
    `- **Spend & Save (automatic):** ${discountTiers.map((t) => `${t.percent}% off $${t.threshold}+`).join(", ")} USD (or local currency equivalent).`,
    `- **First-Order Code:** \`${FIRST_ORDER_CODE}\` for ${FIRST_ORDER_DISCOUNT_PERCENT}% off your first order (checkout automatically applies whichever single discount is higher).`,
    "",
    "## Product FAQ",
    ...faqs.map((faq) => `### ${faq.q}\n${faq.a}`),
    "",
  ].filter((line) => line !== undefined).join("\n");
}

export function renderGuideMarkdown(guide: Guide): string | null {
  const { total, items } = guideProducts(guide);
  if (!items.length) return null;

  const canonicalUrl = `${SITE_URL}/guides/${guide.slug}`;
  const regionalLinks = [
    `[US (USD)](${canonicalUrl})`,
    ...countryMarkets.map((code) => `[${code} (${markets[code].currency})](${SITE_URL}${localizedPath(`/guides/${guide.slug}`, code)})`),
  ].join(" · ");

  const comparisonHeader = [
    "| Piece | Price (USD) | Colours | Sizes in Stock | Key Material & Silhouette | Links |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  const comparisonRows = items.map((product) => {
    const inStockSizes = productInStockSizes(product);
    const sizeText = inStockSizes.length ? inStockSizes.join(", ") : (productAllSizes(product).join(", ") || "One Size");
    return `| **${escapeCell(product.name)}** | ${escapeCell(formatProductPriceForMarket(product, "US"))} | ${escapeCell(productColoursLabel(product))} | ${escapeCell(sizeText)} | ${escapeCell(productSilhouetteAndMaterialSummary(product))} | [Shop](${SITE_URL}/products/${product.slug}) · [MD](${productMarkdownUrl(product.slug)}) |`;
  });

  const relatedGuides = guide.related
    .map((slug) => guides.find((g) => g.slug === slug))
    .filter((item): item is Guide => Boolean(item));

  return [
    `# ${guide.title}`,
    "",
    `> **${guide.eyebrow}** · By the AMB BOUTIQUE Style Desk · Reviewed ${formatReviewed(guide.reviewed)} (${guide.reviewed}) · **${total} in-stock ${total === 1 ? "piece" : "pieces"}** · Canonical URL: ${canonicalUrl}`,
    "",
    `- **Regional Storefronts:** ${regionalLinks}`,
    `- **Primary Markets:** ${guide.markets.map((code) => `${markets[code].country} (${markets[code].currency})`).join(", ")}`,
    `- **Markdown Endpoint:** ${guideMarkdownUrl(guide.slug)}`,
    "",
    "## The Short Answer",
    guide.answer,
    "",
    "## How to Choose",
    ...guide.tips.map((tip) => `### ${tip.heading}\n${tip.body}`),
    "",
    `## Side-by-Side Comparison of In-Stock Pieces (${items.length} of ${total})`,
    ...comparisonHeader,
    ...comparisonRows,
    "",
    "## Frequently Asked Questions",
    ...guide.faqs.map((faq) => `### ${faq.q}\n${faq.a}`),
    "",
    "## International Delivery, Currencies & Returns",
    markdownShippingTable(),
    "",
    "## Automatic Spend & Save Offers",
    markdownDiscountsTable(),
    ...(relatedGuides.length
      ? [
        "",
        "## Related Style Guides",
        ...relatedGuides.map((rel) => `- [${rel.title}](${SITE_URL}/guides/${rel.slug}) ([Markdown](${guideMarkdownUrl(rel.slug)})): ${rel.description}`),
      ]
      : []),
    "",
  ].join("\n");
}

export function getLiveCatalogueProducts(): Product[] {
  return products.filter(isLiveProduct);
}
