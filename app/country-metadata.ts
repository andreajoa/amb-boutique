import type { Metadata } from "next";
import { markets, type MarketCode } from "./commerce";
import { pageAlternates } from "./market-path";

// Metadados das páginas que existem nas 5 lojas (EUA + /ca /uk /au /nz). Título e descrição citam o país
// e a moeda: é o que diferencia as versões para o Google além do hreflang.
const where = (market: MarketCode) => (market === "US" ? "the US" : market === "UK" ? "the UK" : markets[market].country);
const og = (market: MarketCode) => markets[market].locale.replace("-", "_");

export function homeMetadata(market: MarketCode): Metadata {
  if (market === "US") return { alternates: pageAlternates("/", "US") };
  const title = `AMB BOUTIQUE ${markets[market].country} | Women’s Dresses & Fashion in ${markets[market].currency}`;
  const description = `Shop women’s dresses, matching sets, rompers, bags and heels in ${markets[market].currency} with tracked delivery to ${where(market)} and 30-day returns.`;
  return {
    title: { absolute: title },
    description,
    alternates: pageAlternates("/", market),
    openGraph: { title, description, url: pageAlternates("/", market).canonical, locale: og(market) },
  };
}

export function shopAllMetadata(market: MarketCode): Metadata {
  const title = market === "US" ? "Shop All Women’s Clothing, Bags & Heels" : `Shop All Women’s Clothing in ${markets[market].currency}`;
  const description = `Every AMB BOUTIQUE dress, set, romper, top, skirt, bag and heel in one place${market === "US" ? ", with free US delivery from $99" : `, priced in ${markets[market].currency} with tracked delivery to ${where(market)}`} and 30-day returns.`;
  return { title, description, alternates: pageAlternates("/collections", market), robots: { index: true, follow: true }, openGraph: { title, description, locale: og(market) } };
}

export function guidesIndexMetadata(market: MarketCode): Metadata {
  return {
    title: "Style Guides: What to Wear, Fabrics & Fit",
    description: `AMB BOUTIQUE style guides for wedding guests, Christmas and New Year’s Eve parties, summer holidays, formalwear, bags and heels${market === "US" ? " — with delivery to the US, Canada, UK, Australia and New Zealand" : `, priced in ${markets[market].currency} for ${where(market)}`}.`,
    alternates: pageAlternates("/guides", market),
    robots: { index: true, follow: true },
  };
}
