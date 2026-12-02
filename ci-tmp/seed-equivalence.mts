// Prova: recomendações calculadas só com a "semente" == calculadas com o catálogo inteiro.
import { getStoreCatalog, getProductPageSeed } from "../app/store-catalog.ts";
import { createCompleteLook, createStyleLooks, rankRecommendations } from "../app/recommendations.ts";
import { storefrontReadyProducts } from "../app/storefront-products.ts";
import type { Product } from "../app/data.ts";

const full = getStoreCatalog();
const slugs = (list: Product[]) => list.map((p) => p.slug).join(",");
const alsoLike = (product: Product, catalog: Product[]) => {
  const picked = [...createCompleteLook(product, catalog, [])];
  if (picked.length < 4) {
    for (const item of rankRecommendations(catalog, [product.slug, ...picked.map((p) => p.slug)], [product.category], [product])) {
      if (picked.length >= 4) break;
      if (!picked.some((p) => p.slug === item.slug)) picked.push(item);
    }
  }
  return picked.slice(0, 4);
};

let bad = 0;
let seedMax = 0;
for (const product of full) {
  const seed = getProductPageSeed(product.slug);
  seedMax = Math.max(seedMax, seed.length);
  const a = createStyleLooks(product, full, []).map((l) => slugs(l.products)).join("|");
  const b = createStyleLooks(product, seed, []).map((l) => slugs(l.products)).join("|");
  const c = slugs(alsoLike(product, full));
  const d = slugs(alsoLike(product, seed));
  if (a !== b || c !== d) {
    bad++;
    if (bad < 5) console.log("DIFF", product.slug, { a, b, c, d });
  }
}
console.log(`product pages: ${full.length} checked, ${bad} different, biggest seed ${seedMax} items`);

const baseScore = (p: Product) => (p.rating ? 4 : 0) - (p.catalogOrder ?? 0) / 100;
const cands = Object.values(storefrontReadyProducts
  .map((p, i) => ({ ...p, catalogOrder: i }))
  .reduce<Record<string, Product[]>>((g, p) => { (g[p.category] ||= []).push(p); return g; }, {}))
  .flatMap((g) => g.sort((a, b) => baseScore(b) - baseScore(a)).slice(0, 4))
  .sort((a, b) => (a.catalogOrder ?? 0) - (b.catalogOrder ?? 0));
const cats = [...new Set(storefrontReadyProducts.map((p) => p.category))];
const prefs: string[][] = [[], ...cats.map((c) => [c]), ...cats.flatMap((a) => cats.filter((b) => b !== a).map((b) => [a, b]))];
let homeBad = 0;
for (const pref of prefs) {
  if (slugs(rankRecommendations(storefrontReadyProducts, [], pref).slice(0, 4)) !== slugs(rankRecommendations(cands, [], pref).slice(0, 4))) homeBad++;
}
console.log(`home edit: ${prefs.length} preference sets, ${homeBad} different, ${cands.length} candidates instead of ${storefrontReadyProducts.length}`);
if (bad || homeBad) process.exit(1);
