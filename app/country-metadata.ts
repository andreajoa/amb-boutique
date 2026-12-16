import type { Metadata } from "next";
import { markets, type MarketCode } from "./commerce";
import { pageAlternates } from "./market-path";
import { SITE_URL } from "./site";

// Metadados das páginas que existem nas 5 lojas (EUA + /ca /uk /au /nz). Título e descrição citam o país,
// a estação correta do hemisfério (inverno em US/CA/UK; verão em AU/NZ) e a moeda local para SEO + GEO + RAG.
const where = (market: MarketCode) => (market === "US" ? "the US" : market === "UK" ? "the UK" : markets[market].country);
const og = (market: MarketCode) => markets[market].locale.replace("-", "_");
const isSouthern = (market: MarketCode) => market === "AU" || market === "NZ";
const marketMd = (market: MarketCode) => `${SITE_URL}/llms/markets/${market.toLowerCase()}`;

const HOME_COPY: Record<Exclude<MarketCode, "US">, { title: string; description: string }> = {
  CA: {
    title: "AMB BOUTIQUE Canada | Winter Occasion Dresses, Knits & Bags (CAD)",
    description:
      "Shop winter wedding-guest, holiday & date-night dresses, velvet & sweater midis, blazer dresses, bags & heels in CAD. Tracked delivery across Canada.",
  },
  UK: {
    title: "AMB BOUTIQUE UK | Occasion, Party & Date-Night Dresses (GBP)",
    description:
      "Shop Christmas party, winter wedding-guest & date-night dresses, velvet & blazer midis, knitwear, bags & heels in GBP. Tracked delivery across the UK.",
  },
  AU: {
    title: "AMB BOUTIQUE Australia | Summer Occasion Dresses & Sets (AUD)",
    description:
      "Shop summer wedding-guest, race-day & date-night dresses, satin slips, halter maxis, linen playsuits & bags in AUD. Tracked delivery across Australia.",
  },
  NZ: {
    title: "AMB BOUTIQUE New Zealand | Summer Occasion Dresses & Sets (NZD)",
    description:
      "Shop summer wedding-guest, formal & date-night dresses, halter maxis, satin slips, linen playsuits & bags in NZD. Tracked delivery across New Zealand.",
  },
};

export function homeMetadata(market: MarketCode): Metadata {
  if (market === "US") {
    return {
      alternates: {
        ...pageAlternates("/", "US"),
        types: { "text/markdown": marketMd("US") },
      },
    };
  }
  const { title, description } = HOME_COPY[market];
  const baseAlternates = pageAlternates("/", market);
  return {
    title: { absolute: title },
    description,
    alternates: {
      ...baseAlternates,
      types: { "text/markdown": marketMd(market) },
    },
    openGraph: { title, description, url: baseAlternates.canonical, locale: og(market) },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function shopAllMetadata(market: MarketCode): Metadata {
  const currency = markets[market].currency;
  const title =
    market === "US"
      ? "Shop All Occasion Dresses, Winter Knits, Bags & Heels"
      : isSouthern(market)
        ? `Shop All Summer Dresses, Playsuits & Bags (${currency})`
        : `Shop All Occasion Dresses, Knits & Bags (${currency})`;
  const description = isSouthern(market)
    ? `Shop AMB BOUTIQUE summer wedding-guest, race-day & date-night dresses, satin slips, halter maxis, playsuits, bags & heels in ${currency} to ${where(market)}.`
    : `Shop AMB BOUTIQUE date-night & wedding-guest dresses, blazer midis, sweater knits, bags & heels${market === "US" ? " — free US shipping $99+" : ` in ${currency} to ${where(market)}`} & 30-day returns.`;
  const baseAlternates = pageAlternates("/collections", market);
  return {
    title,
    description,
    alternates: {
      ...baseAlternates,
      types: { "text/markdown": marketMd(market) },
    },
    robots: { index: true, follow: true },
    openGraph: { title: `${title} | AMB BOUTIQUE`, description, url: baseAlternates.canonical, locale: og(market) },
  };
}

export function guidesIndexMetadata(market: MarketCode): Metadata {
  const currency = markets[market].currency;
  const title =
    market === "US"
      ? "Style Guides: Occasion Dresses, Date Night & Sizing"
      : isSouthern(market)
        ? `Style Guides: Summer Weddings & Date Night (${currency})`
        : `Style Guides: Winter Weddings & Date Night (${currency})`;
  const description = isSouthern(market)
    ? `AMB BOUTIQUE buying guides for summer weddings, Christmas Day lunch, race days, warm-weather Valentine’s date night, linen playsuits & sizing in ${currency}.`
    : `AMB BOUTIQUE buying guides for winter weddings, holiday parties, Valentine’s date night, blazer & sweater dresses, bags, heels & sizing${market === "US" ? " (US, CA, UK, AU, NZ)" : ` in ${currency}`}.`;
  const baseAlternates = pageAlternates("/guides", market);
  return {
    title,
    description,
    alternates: {
      ...baseAlternates,
      types: { "text/markdown": marketMd(market) },
    },
    robots: { index: true, follow: true },
    openGraph: { title: `${title} | AMB BOUTIQUE`, description, url: baseAlternates.canonical, locale: og(market) },
  };
}
