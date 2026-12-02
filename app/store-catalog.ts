import { products, type Product } from "./data";
import { offerCeilingsFor } from "./profitability";
import { createStyleLooks, rankRecommendations } from "./recommendations";

let cached: Product[] | null = null;

/** Browser-safe catalogue: no costs or supplier identity. Sent by /api/store-catalog, never inlined in HTML. */
export function getStoreCatalog(): Product[] {
  if (cached) return cached;
  cached = products.map((product) => {
    const storeProduct = { ...product };
    delete storeProduct.description;
    delete storeProduct.materials;
    delete storeProduct.care;
    delete storeProduct.garmentMeasurements;
    delete storeProduct.stripePriceId;
    delete storeProduct.vendor;
    delete storeProduct.weightOz;
    // The cart applies offers from these ceilings; costs never leave the server.
    storeProduct.offerCeilingByPrice = offerCeilingsFor(product);
    return storeProduct;
  });
  return cached;
}

/**
 * The few catalogue items a product page recommends on first render (no shopper
 * preferences yet), tagged with their catalogue position so the recommendation
 * ranking over this subset matches the ranking over the full catalogue.
 */
export function getProductPageSeed(slug: string): Product[] {
  const catalog = getStoreCatalog();
  const anchor = catalog.find((product) => product.slug === slug);
  if (!anchor) return [];
  const picked = new Set<string>([anchor.slug]);
  for (const look of createStyleLooks(anchor, catalog, [])) for (const item of look.products) picked.add(item.slug);
  const fill = rankRecommendations(catalog, [...picked], [anchor.category], [anchor]).slice(0, 4);
  for (const item of fill) picked.add(item.slug);
  return catalog.flatMap((product, index) => picked.has(product.slug) ? [{ ...product, catalogOrder: index }] : []);
}
