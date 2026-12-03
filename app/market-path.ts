import { marketCodes, type MarketCode } from "./commerce";
import { SITE_URL } from "./site";

// Lojas por país (SEO internacional, modelo Showpo): /ca, /uk, /au, /nz servem as mesmas páginas
// com preço na moeda local já no HTML. Os EUA ficam sem prefixo (x-default).
export type CountryMarket = Exclude<MarketCode, "US">;
export const countryMarkets: CountryMarket[] = ["CA", "UK", "AU", "NZ"];
export const marketPrefix: Record<CountryMarket, string> = { CA: "ca", UK: "uk", AU: "au", NZ: "nz" };
export const hreflang: Record<MarketCode, string> = { US: "en-US", CA: "en-CA", UK: "en-GB", AU: "en-AU", NZ: "en-NZ" };

export function marketFromPath(pathname: string | null | undefined): CountryMarket | null {
  const first = (pathname || "").split("/")[1]?.toLowerCase();
  return countryMarkets.find((code) => marketPrefix[code] === first) ?? null;
}

/** Caminho sem o prefixo do país ("/uk/products/x" → "/products/x"). */
export function basePath(pathname: string) {
  const market = marketFromPath(pathname);
  if (!market) return pathname || "/";
  const rest = pathname.slice(marketPrefix[market].length + 1);
  return rest || "/";
}

/** Caminho do mesmo conteúdo na loja de outro país. */
export function localizedPath(path: string, market: MarketCode) {
  const clean = basePath(path);
  if (market === "US") return clean;
  return `/${marketPrefix[market]}${clean === "/" ? "" : clean}`;
}

/** hreflang recíproco de uma página (self + os outros 4 + x-default), no formato do Metadata do Next. */
export function languageAlternates(path: string): Record<string, string> {
  const entries = marketCodes.map((code) => [hreflang[code], `${SITE_URL}${localizedPath(path, code)}`] as const);
  return { ...Object.fromEntries(entries), "x-default": `${SITE_URL}${basePath(path)}` };
}

export function pageAlternates(path: string, market: MarketCode) {
  return { canonical: `${SITE_URL}${localizedPath(path, market)}`, languages: languageAlternates(path) };
}
