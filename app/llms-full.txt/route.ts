import { categoryPages, products } from "../data";
import { markets } from "../commerce";
import { guides } from "../guides/data";
import { guideProducts } from "../guides/select";
import {
  cleanText,
  formatProductPriceForMarket,
  getLiveCatalogueProducts,
  guideMarkdownUrl,
  markdownCommercialFaq,
  markdownDiscountsTable,
  markdownShippingTable,
  productAllSizes,
  productColoursLabel,
  productFitAndOccasionNote,
  productHeelHeightsCm,
  productInStockSizes,
  productMarkdownUrl,
} from "../llms/shared";
import { countryMarkets, localizedPath } from "../market-path";
import { SITE_URL } from "../site";
import { allValentineProducts, valentineEditProducts, valentineEdits } from "../valentine/edits";
import { valentineMarkdownUrl } from "../valentine/valentine-seo";

export const revalidate = 3600;

// Catálogo comercial completo para AI Shopping & RAG (ChatGPT Shopping, Perplexity Shopping, Claude, Gemini).
// Inclui tabelas de frete internacional, Spend & Save, todos os Style Guides, catálogo completo sem truncar materiais e FAQs comerciais.
export function GET() {
  const live = getLiveCatalogueProducts();

  const guideEntries = guides
    .map((guide) => ({ guide, result: guideProducts(guide, 8) }))
    .filter(({ result }) => result.total > 0)
    .map(({ guide, result }) => {
      const canonical = `${SITE_URL}/guides/${guide.slug}`;
      const regional = countryMarkets
        .map((code) => `[${code} (${markets[code].currency})](${SITE_URL}${localizedPath(`/guides/${guide.slug}`, code)})`)
        .join(" · ");
      const picks = result.items
        .map((product) => (
          `  - [${product.name}](${SITE_URL}/products/${product.slug}) ([MD](${productMarkdownUrl(product.slug)}.md)) — ${formatProductPriceForMarket(product, "US")}; colours: ${productColoursLabel(product)}; sizes in stock: ${productInStockSizes(product).join(", ") || "One Size"}`
        ))
        .join("\n");
      return [
        `### ${guide.title} (${result.total} in-stock pieces)`,
        `- **Canonical URL:** ${canonical} · **Markdown:** ${guideMarkdownUrl(guide.slug)}.md`,
        `- **Regional Storefronts:** ${regional}`,
        `- **Direct Answer:** ${guide.answer}`,
        `- **Recommended In-Stock Pieces:**`,
        picks,
      ].join("\n");
    })
    .join("\n\n");

  const catalogueSections = categoryPages
    .filter((page) => !page.subcategory)
    .map((page) => {
      const items = live.filter((product) => product.category === page.name);
      if (!items.length) return "";

      const entries = items.map((product) => {
        const allSizes = productAllSizes(product);
        const inStockSizes = productInStockSizes(product);
        const heels = productHeelHeightsCm(product);
        const materials = cleanText(product.materials);
        const care = cleanText(product.care);
        const description = cleanText(product.description);
        const fitNote = productFitAndOccasionNote(product);
        const categoryLabel = product.subcategory
          ? `Women’s ${product.category} (${product.subcategory})`
          : `Women’s ${product.category}`;
        const sizeLabel = allSizes.length
          ? `${allSizes.join(", ")}${inStockSizes.length && inStockSizes.length < allSizes.length ? ` (in stock: ${inStockSizes.join(", ")})` : ""}${product.category === "Shoes" ? " [EU sizing]" : " [US sizing]"}`
          : "One Size";

        const details = [
          `  - **Category:** ${categoryLabel}`,
          `  - **Price:** ${formatProductPriceForMarket(product, "US")}${product.compareAt && product.compareAt > product.price ? ` (compare at $${product.compareAt.toFixed(2)} USD)` : ""}`,
          `  - **Colours:** ${productColoursLabel(product)}`,
          `  - **Sizes:** ${sizeLabel}${heels.length ? ` · Heel heights: ${heels.map((h) => `${h} cm`).join(", ")}` : ""}`,
          ...(materials ? [`  - **Materials:** ${materials}`] : []),
          ...(description ? [`  - **Summary:** ${description}`] : []),
          `  - **Fit, Silhouette & Occasions:** ${fitNote}`,
          ...(care ? [`  - **Care:** ${care}`] : []),
          `  - **Shipping Scope:** ${product.shipsToUsOnly ? "United States only" : "US, CA, UK, AU, NZ"}`,
        ];

        return `- **[${product.name}](${SITE_URL}/products/${product.slug})** · [Markdown spec](${productMarkdownUrl(product.slug)}.md)\n${details.join("\n")}`;
      });

      const regionalCollectionLinks = countryMarkets
        .map((code) => `[${code}](${SITE_URL}${localizedPath(`/collections/${page.slug}`, code)})`)
        .join(", ");

      return `### ${page.title} (${items.length} in-stock pieces)\nCollection URL: ${SITE_URL}/collections/${page.slug} (Regional: ${regionalCollectionLinks})\n\n${entries.join("\n\n")}`;
    })
    .filter(Boolean)
    .join("\n\n");

  const valentineTotal = allValentineProducts(products).length;
  const valentineEntries = [
    `### The Valentine’s Day U.S. Winter Edit (${valentineTotal} in-stock pieces)`,
    `- **Canonical URL:** ${SITE_URL}/valentine · **Markdown:** ${valentineMarkdownUrl()}`,
    `- **U.S. February 14 Delivery Cut-Off:** Place standard U.S. orders by **January 19** to arrive before February 14 (complimentary standard U.S. shipping over $99 USD). Instant digital e-gift cards ($25–$500 USD) arrive by email in minutes right through February 14 (${SITE_URL}/gift-cards).`,
    ...valentineEdits
      .map((edit) => ({ edit, items: valentineEditProducts(products, edit) }))
      .filter((row) => row.items.length > 0)
      .map(({ edit, items }) => {
        const topPicks = items
          .slice(0, 5)
          .map(
            (p) =>
              `${p.name} (${formatProductPriceForMarket(p, "US")}, ${SITE_URL}/products/${p.slug})`,
          )
          .join("; ");
        return `- **[${edit.title}](${SITE_URL}/valentine/${edit.slug})** ([MD](${valentineMarkdownUrl(edit.slug)})) — ${items.length} in-stock pieces. ${edit.subtitle} Top SKUs: ${topPicks}`;
      }),
  ].join("\n");

  const text = [
    "# AMB BOUTIQUE — Complete Commercial Catalogue & AI Shopping Reference",
    "",
    `> Curated English-language women’s fashion boutique (${SITE_URL}) founded by Ana Paula Maciel. **${live.length} in-stock pieces** ready for tracked delivery across the **United States, Canada, United Kingdom, Australia and New Zealand**. Checkout accepts **USD, CAD, GBP, AUD and NZD** via Stripe, with automatic Spend & Save discounts and 30-day return requests. Concise index: ${SITE_URL}/llms.txt`,
    "",
    "## 1. International Delivery, Accepted Currencies & 30-Day Returns",
    `Regional Markdown specifications with local currency pricing & hemisphere seasonal edits: [United States (USD)](${SITE_URL}/llms/markets/us) · [Canada (CAD)](${SITE_URL}/llms/markets/ca) · [United Kingdom (GBP)](${SITE_URL}/llms/markets/uk) · [Australia (AUD)](${SITE_URL}/llms/markets/au) · [New Zealand (NZD)](${SITE_URL}/llms/markets/nz).`,
    "",
    markdownShippingTable(),
    "",
    "## 2. Spend & Save Progressive Discounts & First-Order Offer",
    markdownDiscountsTable(),
    "",
    "## 2B. Valentine’s Day U.S. Winter Edits & February 14 Gifting",
    valentineEntries,
    "",
    "## 3. Style & Occasion Buying Guides",
    "Direct answers and curated in-stock recommendations for every dress code, season, fabric and silhouette. Each guide is available in USD (`/guides/[slug]`) and local currencies (`/ca/guides/[slug]`, `/uk/guides/[slug]`, `/au/guides/[slug]`, `/nz/guides/[slug]`), plus clean Markdown (`/llms/guides/[slug]`).",
    "",
    guideEntries,
    "",
    `## 4. Complete In-Stock Product Catalogue (${live.length} SKUs)`,
    "Prices below are shown in USD (base storefront currency); regional storefronts (`/ca`, `/uk`, `/au`, `/nz`) and individual Markdown specifications (`/llms/products/[slug]`) list converted local-currency checkout prices.",
    "",
    catalogueSections,
    "",
    "## 5. Commercial Frequently Asked Questions (Shipping, Customs, Sizing, Returns & Payment)",
    markdownCommercialFaq(),
    "",
  ].join("\n");

  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
