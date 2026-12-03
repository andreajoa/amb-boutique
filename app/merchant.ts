import type { Product } from "./data";

import { SITE_URL } from "./site";

// Mesmo host canônico do site (www): o apex agora redireciona com 301.
export const merchantSiteUrl = SITE_URL;

// Some shoe products use a 1x3 vertical editorial sprite in the storefront gallery.
// Merchant Center must receive one clean standalone AMB product image, never a sprite or external supplier CDN.
// 836x836 (quadro de cima da tira, ampliado com Lanczos): o Google exige >= 500x500 a partir de 31/01/2027.
export const merchantImageOverrides: Record<string, string> = {
  "bianca-buckle-slingback": "/products/bianca-buckle-slingback/merchant-primary.webp",
  "celeste-buckle-slingback": "/products/celeste-buckle-slingback/merchant-primary.webp",
  "cognac-buckle-pump": "/products/cognac-buckle-pump/merchant-primary.webp",
  "elodie-crystal-slingback": "/products/elodie-crystal-slingback/merchant-primary.webp",
  "luna-crystal-sandal": "/products/luna-crystal-sandal/merchant-primary.webp",
  "monaco-buckle-slingback": "/products/monaco-buckle-slingback/merchant-primary.webp",
  "mosaic-buckle-pump": "/products/mosaic-buckle-pump/merchant-primary.webp",
  "noir-crystal-sandal": "/products/noir-crystal-sandal/merchant-primary.webp",
  "onyx-buckle-pump": "/products/onyx-buckle-pump/merchant-primary.webp",
  "rouge-buckle-pump": "/products/rouge-buckle-pump/merchant-primary.webp",
  "sable-buckle-pump": "/products/sable-buckle-pump/merchant-primary.webp",
  "solene-woven-slingback": "/products/solene-woven-slingback/merchant-primary.webp",
  "valentina-crystal-sandal": "/products/valentina-crystal-sandal/merchant-primary.webp",
};

const supportedRaster = /\.(?:jpe?g|png|webp|gif|bmp|tiff?)(?:\?.*)?$/i;

function absoluteImage(image: string) {
  return image.startsWith("http") ? image : `${merchantSiteUrl}${image}`;
}

export function getMerchantImage(product: Product): string | null {
  const override = merchantImageOverrides[product.slug];
  if (override) return absoluteImage(override);

  const image = product.images?.find((candidate) =>
    supportedRaster.test(candidate) &&
    !candidate.includes("user-replacements-atlas") &&
    !candidate.includes("amb-shoes-atlas")
  );

  return image ? absoluteImage(image) : null;
}

export function getMerchantAdditionalImages(product: Product): string[] {
  const primary = getMerchantImage(product);
  const unique = new Set<string>();

  for (const image of product.images || []) {
    if (!supportedRaster.test(image) || image.includes("user-replacements-atlas") || image.includes("amb-shoes-atlas")) continue;
    const absolute = absoluteImage(image);
    if (absolute !== primary) unique.add(absolute);
    if (unique.size >= 10) break;
  }

  return [...unique];
}

// Categoria específica do Google (taxonomia oficial): categoria genérica "Clothing" tira a peça de buscas como "velvet midi dress".
const googleCategoryByStoreCategory: Record<Product["category"], string> = {
  Dresses: "Apparel & Accessories > Clothing > Dresses",
  Tops: "Apparel & Accessories > Clothing > Shirts & Tops",
  Sets: "Apparel & Accessories > Clothing > Outfit Sets",
  Playsuits: "Apparel & Accessories > Clothing > One-Pieces > Jumpsuits & Rompers",
  Skirts: "Apparel & Accessories > Clothing > Skirts",
  Pants: "Apparel & Accessories > Clothing > Pants",
  Shorts: "Apparel & Accessories > Clothing > Shorts",
  Knitwear: "Apparel & Accessories > Clothing > Shirts & Tops",
  Bags: "Apparel & Accessories > Handbags, Wallets & Cases > Handbags",
  Shoes: "Apparel & Accessories > Shoes",
  Accessories: "Apparel & Accessories > Clothing Accessories",
};

export function getGoogleProductCategory(product: Product) {
  return googleCategoryByStoreCategory[product.category] || "Apparel & Accessories > Clothing";
}

export function merchantVariantLink(product: Product, size?: string, heelHeightCm?: number) {
  const params = new URLSearchParams();
  if (size) params.set("size", size);
  if (heelHeightCm !== undefined) params.set("heel", String(heelHeightCm));
  const query = params.toString();
  return `${merchantSiteUrl}/products/${product.slug}${query ? `?${query}` : ""}`;
}
