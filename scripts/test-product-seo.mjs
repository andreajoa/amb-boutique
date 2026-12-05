// SEO/GEO de cauda longa: textos únicos, tamanhos certos, guias cobrindo o catálogo e FAQ com dados reais.
import assert from "node:assert/strict";
import fs from "node:fs";
import Module, { createRequire } from "node:module";
import ts from "typescript";

const load = createRequire(import.meta.url);
const compile = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, resolveJsonModule: true },
    fileName: filename,
  });
  module._compile(outputText, filename);
};
load.extensions[".ts"] = compile;
const originalLoad = Module._load;
Module._load = function (name, ...args) {
  if (name === "server-only") return {};
  return originalLoad.call(this, name, ...args);
};

const { products, categoryPages } = load("../app/data.ts");
const { guides } = load("../app/guides/data.ts");
const { guideProducts } = load("../app/guides/select.ts");
const seo = load("../app/products/[slug]/product-seo.ts");
const { resolveCustomerDeliveryWindow } = load("../app/product-delivery-shared.ts");
const { productImageAlt } = load("../app/product-image-alt.ts");

for (const market of ["US", "CA", "UK", "AU", "NZ"]) {
  const list = products.filter((product) => market === "US" || !product.shipsToUsOnly);
  const descriptions = list.map((product) => seo.productMetaDescription(product, market));
  assert.equal(new Set(descriptions).size, descriptions.length, `${market}: meta descriptions repetidas`);
  for (const [index, text] of descriptions.entries()) {
    assert.ok(text.length >= 110 && text.length <= 160, `${market} ${list[index].slug}: meta description com ${text.length} caracteres`);
  }
  const titles = list.map((product) => { const title = seo.productTitle(product); return typeof title === "string" ? `${title} | AMB BOUTIQUE` : title.absolute; });
  for (const title of titles) assert.ok(title.length <= 70, `título > 70: ${title}`);
  for (const product of list.slice(0, 300)) {
    const faqs = seo.productFaqs(product, market, resolveCustomerDeliveryWindow(market), undefined, product.price || 50);
    assert.ok(faqs.length >= 3, `${product.slug}: FAQ curta`);
    for (const faq of faqs) assert.ok(!/within 0 days|\bundefined\b|NaN/.test(faq.a), `${product.slug}: FAQ com texto quebrado: ${faq.a}`);
  }
}

const sellable = products.filter((product) => product.price > 0 || product.sizePrices);
const covered = sellable.filter((product) => guides.some((guide) => guide.match(product))).length;
assert.ok(covered / sellable.length >= 0.98, `só ${covered}/${sellable.length} peças caem em algum guia`);

const slugs = new Set(guides.map((guide) => guide.slug));
assert.equal(slugs.size, guides.length, "slug de guia repetido");
for (const guide of guides) {
  for (const related of guide.related) assert.ok(slugs.has(related), `${guide.slug}: related inexistente ${related}`);
  assert.ok(guideProducts(guide).total >= 6, `${guide.slug}: menos de 6 peças em estoque`);
  assert.ok(`${guide.metaTitle} | AMB BOUTIQUE`.length <= 70, `${guide.slug}: metaTitle longo`);
  assert.ok(guide.description.length >= 110 && guide.description.length <= 200, `${guide.slug}: description fora do tamanho`);
}
for (const page of categoryPages) assert.ok(page.metaTitle && `${page.metaTitle} | AMB BOUTIQUE`.length <= 70, `${page.slug}: metaTitle`);

assert.equal(productImageAlt({ name: "Vesper Belted Romper", colorNames: ["Black"] }, "/products/vesper/front.webp", 0), "Vesper Belted Romper in Black, front view");
assert.equal(productImageAlt({ name: "Lyra Dress — Red", colorNames: ["Red"] }, "/x/back.webp", 1), "Lyra Dress — Red, back view");

console.log(`product SEO ok: ${products.length} peças, ${guides.length} guias, cobertura ${(covered / sellable.length * 100).toFixed(1)}%`);
