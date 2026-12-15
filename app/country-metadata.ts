import type { Metadata } from "next";
import { markets, type MarketCode } from "./commerce";
import { pageAlternates } from "./market-path";
import { SITE_URL } from "./site";

// Metadados das páginas que existem nas 5 lojas (EUA + /ca /uk /au /nz). Título e descrição citam o país
// e a moeda: é o que diferencia as versões para o Google além do hreflang.
const where = (market: MarketCode) => (market === "US" ? "the US" : market === "UK" ? "the UK" : markets[market].country);
const og = (market: MarketCode) => markets[market].locale.replace("-", "_");

export function homeMetadata(market: MarketCode): Metadata {
  if (market === "US") {
    return {
      alternates: {
        ...pageAlternates("/", "US"),
        types: { "text/markdown": `${SITE_URL}/llms.txt` },
      },
    };
  }
  const title = `AMB BOUTIQUE ${markets[market].country} | Dresses, Knits & Bags (${markets[market].currency})`;
  const description = `Shop date-night & wedding-guest dresses, blazer midis, winter sweater knits, bags & heels in ${markets[market].currency}. Tracked delivery to ${where(market)}.`;
  return {
    title: { absolute: title },
    description,
    alternates: pageAlternates("/", market),
    openGraph: { title, description, url: pageAlternates("/", market).canonical, locale: og(market) },
  };
}

export function shopAllMetadata(market: MarketCode): Metadata {
  const title = market === "US" ? "Shop All Occasion Dresses, Winter Knits, Bags & Heels" : `Shop All Dresses, Knits & Bags in ${markets[market].currency}`;
  const description = `Shop AMB BOUTIQUE date-night & wedding-guest dresses, blazer midis, sweater knits, bags & heels${market === "US" ? " — free US shipping $99+" : ` in ${markets[market].currency} to ${where(market)}`} & 30-day returns.`;
  return { title, description, alternates: pageAlternates("/collections", market), robots: { index: true, follow: true }, openGraph: { title, description, locale: og(market) } };
}

export function guidesIndexMetadata(market: MarketCode): Metadata {
  return {
    title: "Style Guides: Valentine’s Date Night, Wedding Guests & Fit",
    description: `AMB BOUTIQUE buying guides for winter Valentine’s Day date night, Galentine’s, blazer & sweater dresses, wedding guests, bags & heels${market === "US" ? " (US, CA, UK, AU, NZ)" : ` in ${markets[market].currency}`}.`,
    alternates: pageAlternates("/guides", market),
    robots: { index: true, follow: true },
  };
}
