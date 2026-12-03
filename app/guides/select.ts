import { products, type Product } from "../data";
import { deliveryWindows, formatMarketPrice, getShippingQuotes, markets, marketCodes, US_FREE_SHIPPING_THRESHOLD_USD, type MarketCode } from "../commerce";
import { HANDLING_DAYS } from "../seo-policies";
import { shipToSlug } from "../ship-to/data";
import type { Guide } from "./data";

export const GUIDE_PRODUCT_LIMIT = 48;

const inStock = (p: Product) => typeof p.stock === "number" && p.stock > 0 && Boolean(p.images?.length);

/** Produtos reais do guia: em estoque, com foto; nomes que casam com `boost` primeiro, depois a ordem da loja. */
export function guideProducts(guide: Guide, limit = GUIDE_PRODUCT_LIMIT) {
  const matched = products.filter((product) => inStock(product) && guide.match(product));
  const ranked = guide.boost
    ? [...matched.filter((p) => guide.boost!.test(p.name)), ...matched.filter((p) => !guide.boost!.test(p.name))]
    : matched;
  return { total: matched.length, items: ranked.slice(0, limit) };
}

export type DeliveryRow = { code: MarketCode; country: string; currency: string; days: string; from: string; note: string; href: string };

/** Tabela de entrega por país a partir das regras reais do checkout (peso de uma peça leve, ≤ 8 oz). */
export function deliveryRows(): DeliveryRow[] {
  return marketCodes.map((code) => {
    const market = markets[code];
    const window = deliveryWindows[code];
    const lightest = getShippingQuotes(code, 0, 8)[0].amountUsd;
    return {
      code,
      country: market.country,
      currency: market.currency,
      days: `${HANDLING_DAYS.min}–${HANDLING_DAYS.max} days to dispatch, then about ${window.min}–${window.max} business days`,
      from: code === "US" ? `Free from ${formatMarketPrice(US_FREE_SHIPPING_THRESHOLD_USD, "US")}, otherwise from ${formatMarketPrice(lightest, "US")}` : `From about ${formatMarketPrice(lightest, code)} (${formatMarketPrice(lightest, "US")}), by parcel weight`,
      note: code === "US" ? "No import duties" : "Import taxes and duties may apply on arrival",
      href: `/ship-to/${shipToSlug[code]}`,
    };
  });
}

export const formatReviewed = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
