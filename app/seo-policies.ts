import { convertFromUsd, deliveryWindows, getShippingQuotes, markets, marketCodes, type MarketCode } from "./commerce";
import { SITE_URL } from "./site";

// ISO 3166-1 alpha-2 (schema.org e Google usam GB, a loja usa UK internamente).
export const isoCountry: Record<MarketCode, string> = { US: "US", CA: "CA", UK: "GB", AU: "AU", NZ: "NZ" };
export const servedIsoCountries = marketCodes.map((code) => isoCountry[code]);

/** Preparo padrão da página /shipping: 1–3 dias úteis antes do envio. */
export const HANDLING_DAYS = { min: 1, max: 3 } as const;

/**
 * Política de devolução igual à página /returns (30 dias após a entrega, pelo correio,
 * frete de devolução por conta da cliente salvo defeito/erro). Google Search e Merchant
 * leem estes campos para mostrar "30-day returns" no resultado.
 */
export const merchantReturnPolicy = {
  "@type": "MerchantReturnPolicy",
  "@id": `${SITE_URL}/returns#policy`,
  applicableCountry: servedIsoCountries,
  returnPolicyCountry: "US",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 30,
  returnMethod: "https://schema.org/ReturnByMail",
  // A cliente paga a postagem de volta (salvo defeito/erro, ver /returns).
  returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  refundType: "https://schema.org/FullRefund",
  itemCondition: "https://schema.org/NewCondition",
  merchantReturnLink: `${SITE_URL}/returns`,
} as const;

/** OfferShippingDetails para os 5 países com a tarifa real do checkout (commerce.ts). */
export function offerShippingDetails(priceUsd: number, weightOz = 12, transitOverride?: { min: number; max: number }, currencyMarket: MarketCode = "US") {
  return marketCodes.map((market) => {
    const quote = getShippingQuotes(market, priceUsd, weightOz)[0];
    const transit = market === "US" && transitOverride ? transitOverride : deliveryWindows[market];
    return {
      "@type": "OfferShippingDetails",
      shippingDestination: { "@type": "DefinedRegion", addressCountry: isoCountry[market] },
      shippingRate: { "@type": "MonetaryAmount", value: convertFromUsd(quote.amountUsd, currencyMarket).toFixed(2), currency: markets[currencyMarket].currency },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: { "@type": "QuantitativeValue", minValue: HANDLING_DAYS.min, maxValue: HANDLING_DAYS.max, unitCode: "DAY" },
        transitTime: { "@type": "QuantitativeValue", minValue: transit.min, maxValue: transit.max, unitCode: "DAY" },
      },
    };
  });
}

export function marketList() {
  return marketCodes.map((code) => markets[code]);
}
