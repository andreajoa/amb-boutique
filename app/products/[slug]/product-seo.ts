// SEO/GEO de cauda longa da página de produto: perguntas e respostas com dados REAIS da peça
// (tamanhos, material, cuidados, prazo e frete do país, devolução), guias relacionados e textos únicos por cor.
import type { Product } from "../../data";
import { guides, type Guide } from "../../guides/data";
import { formatMarketPrice, getShippingQuotes, US_FREE_SHIPPING_THRESHOLD_USD, type MarketCode } from "../../commerce";
import type { ResolvedCustomerDeliveryWindow } from "../../product-delivery-shared";

export type ProductFaq = { q: string; a: string };

const BRAND = "AMB BOUTIQUE";
const COUNTRY_PHRASE: Record<MarketCode, string> = { US: "the United States", CA: "Canada", UK: "the United Kingdom", AU: "Australia", NZ: "New Zealand" };

function listJoin(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function sentence(text: string) {
  const clean = text.trim().replace(/\s+/g, " ");
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

function productSizes(product: Product) {
  const sizes = product.shoeVariants?.length
    ? [...new Set(product.shoeVariants.flatMap((variant) => variant.sizes))]
    : product.sizes || [];
  return sizes.map((size) => size.trim()).filter(Boolean);
}

/** Até 3 guias que casam com a peça: primeiro os do país da loja, depois os que destacam o nome dela. */
export function productGuides(product: Product, market: MarketCode, limit = 3): Guide[] {
  const score = (guide: Guide) => (guide.markets.includes(market) ? 0 : 2) + (guide.boost?.test(product.name) ? 0 : 1);
  return guides
    .filter((guide) => guide.match(product))
    .map((guide, order) => ({ guide, order, score: score(guide) }))
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map(({ guide }) => guide);
}

export function productFaqs(
  product: Product,
  market: MarketCode,
  delivery: ResolvedCustomerDeliveryWindow,
  preparationNotice: string | undefined,
  priceUsd: number,
): ProductFaq[] {
  const faqs: ProductFaq[] = [];
  const name = product.name;
  const sizes = productSizes(product);
  const isShoe = product.category === "Shoes";

  if (sizes.length > 1 || (sizes.length === 1 && !/one size/i.test(sizes[0]))) {
    faqs.push({
      q: `What sizes does the ${name} come in?`,
      a: isShoe
        ? `It is available in EU sizes ${listJoin(sizes)}. Use the AMB BOUTIQUE size guide to convert from US, UK or AU shoe sizes before ordering.`
        : `It is available in ${sizes.length === 1 ? "size" : "sizes"} ${listJoin(sizes)}. Compare your bust, waist and hip measurements with the AMB BOUTIQUE size guide before ordering.`,
    });
  }

  if (product.materials?.trim()) {
    faqs.push({
      q: `What is the ${name} made of?`,
      a: `${sentence(product.materials)}${product.care?.trim() ? ` Care: ${sentence(product.care)}` : ""}`,
    });
  }

  if (product.shipsToUsOnly) {
    faqs.push({
      q: `Where does the ${name} ship?`,
      a: "This piece ships within the United States only.",
    });
  }
  const place = COUNTRY_PHRASE[market];
  const timing = delivery.isSupplierLinked
    ? `Estimated total delivery for this piece to ${place} is ${delivery.windowLabel}${delivery.prepMin > 0 ? `, including ${delivery.prepMin} days of order preparation before dispatch` : ""}.`
    : `${delivery.prepMin > 0 ? `Orders are prepared within ${delivery.prepMin} days before dispatch, then standard` : "Standard"} transit to ${place} is about ${delivery.transitMin}–${delivery.transitMax} business days.`;
  const quote = getShippingQuotes(market, priceUsd, product.weightOz || 12)[0];
  const cost = market === "US"
    ? quote.amountUsd === 0
      ? "Standard U.S. delivery is complimentary for this piece."
      : `Standard U.S. delivery is ${formatMarketPrice(quote.amountUsd, "US")}, and complimentary on orders of ${formatMarketPrice(US_FREE_SHIPPING_THRESHOLD_USD, "US")} or more.`
    : `Tracked delivery to ${place} for this piece on its own is about ${formatMarketPrice(quote.amountUsd, market)}; import taxes and duties may apply on arrival.`;
  faqs.push({
    q: `How long does delivery of the ${name} to ${place} take?`,
    a: `${preparationNotice ? `${sentence(preparationNotice)} ` : ""}${timing} ${cost} Estimates, not guarantees.`,
  });

  if (!product.shipsToUsOnly) {
    faqs.push({
      q: `Which countries does ${BRAND} ship the ${name} to?`,
      a: "It ships to the United States, Canada, the United Kingdom, Australia and New Zealand, with prices shown in USD, CAD, GBP, AUD and NZD in each country’s store.",
    });
  }

  faqs.push({
    q: `Can I return the ${name}?`,
    a: "You may request a return within 30 days after delivery. Items must be unworn, unwashed and returned with original tags and packaging, and the return must be authorized first by emailing info@ambboutique.online. Unless the item arrived defective or incorrect, original delivery charges and return postage are not refundable. Final sale items, gift cards and opened hygiene-sensitive items cannot be returned.",
  });

  return faqs;
}

/** Meta description única por cor e país (as cores da mesma peça repetiam o mesmo texto). */
export function productMetaDescription(product: Product, market: MarketCode) {
  const base = product.name.split(" — ")[0];
  const color = product.colorNames?.[0];
  const source = (product.description || `${base}, a women’s ${product.category.toLowerCase()} style curated by ${BRAND}.`).replace(/\s+/g, " ").trim();
  const sentences = source.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g)?.map((part) => part.trim()).filter(Boolean) || [source];
  let lead = sentences[0];
  for (const next of sentences.slice(1)) {
    // Frase seguinte inteira se couber; se o começo ficou curto, entra cortada (com reticências).
    if (`${lead} ${next}`.length > 125 && lead.length >= 90) break;
    lead = `${lead} ${next}`;
    if (lead.length > 125) break;
  }
  if (!lead.toLowerCase().includes(base.toLowerCase())) lead = `${base}: ${lead}`;
  const variant = product.name.split(" — ")[1]?.trim();
  const heel = variant && /\d\s?cm$/i.test(variant) ? `${variant} heel` : undefined;
  // Só conta como "já tem a cor" se ela abre a descrição (textos que listam todas as cores não diferenciam).
  const colorLabel = color && !lead.slice(0, 70).toLowerCase().includes(color.toLowerCase()) ? color : undefined;
  const colorPart = colorLabel || heel ? `${[colorLabel ? `In ${colorLabel}` : "", heel || ""].filter(Boolean).join(", ")}. ` : "";
  const tail = `${colorPart}${product.shipsToUsOnly ? "Ships within the US" : `Ships to ${COUNTRY_PHRASE[market]}`} · 30-day returns.`;
  const room = 158 - tail.length - 1;
  const cut = lead.length <= room ? sentence(lead) : `${lead.slice(0, room - 1).replace(/[\s,;:—-]+\S*$/, "")}…`;
  return `${cut} ${tail}`;
}

/** Título: o template do layout soma " | AMB BOUTIQUE" (total ≤ 70); nomes curtos ganham cor e categoria. */
export function productTitle(product: Product): string | { absolute: string } {
  const suffix = ` | ${BRAND}`.length;
  if (product.name.length + suffix > 70) return { absolute: product.name.slice(0, 70) };
  if (product.name.length + suffix >= 30) return product.name;
  const color = product.colorNames?.[0];
  const withColor = color && !product.name.toLowerCase().includes(color.toLowerCase()) ? `${product.name} in ${color}` : product.name;
  if (withColor.length + suffix >= 30) return withColor;
  return `${withColor} — Women’s ${product.category}`;
}
