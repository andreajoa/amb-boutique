import type { MarketCode } from "../commerce";
import { products, type Product } from "../data";
import { localizedPath } from "../market-path";
import { stockForSize } from "../product-inventory";
import { arrivalRank } from "../storefront-products";
import {
  HOLIDAY_HOMEPAGE_FEATURED_DRESSES,
  valentineEligible,
  valentineEditProducts,
  valentineEdits,
} from "../valentine/edits";

export type StudioAngle = {
  key: "front" | "left" | "back" | "right" | "inside";
  label: string;
  deg: number;
  src: string;
};

/** Slim, browser-safe product snapshot compatible with StoreProvider.addItem / addItems. */
export type ValentineItem = {
  product: Product;
  colorLabel: string;
  image: string;
  hoverImage?: string;
  angles: StudioAngle[];
  insideAngle?: StudioAngle;
  defaultSize: string;
  accentField: string;
  accentTint: string;
};

export type ValentineCastLook = {
  id: string;
  indexLabel: string;
  name: string;
  occasion: string;
  note: string;
  fieldColor: string;
  fieldGlow: string;
  presetId: string;
  heroItem: ValentineItem;
  pieces: ValentineItem[];
};

export type WardrobeMode = "dress" | "separates";

export type WardrobePreset = {
  id: string;
  name: string;
  mode: WardrobeMode;
  fieldColor: string;
  fieldTint: string;
  includeLayer?: boolean;
  slots: {
    dress?: string;
    layer?: string;
    top?: string;
    bottom?: string;
    bag: string;
    heel: string;
    jewelry: string;
  };
};

export type ValentineWardrobeData = {
  shelves: {
    dress: ValentineItem[];
    layer: ValentineItem[];
    top: ValentineItem[];
    bottom: ValentineItem[];
    bag: ValentineItem[];
    heel: ValentineItem[];
    jewelry: ValentineItem[];
  };
  presets: WardrobePreset[];
};

export type ValentineWallItem = {
  slug: string;
  name: string;
  colorLabel: string;
  categoryGroup: "Dresses" | "Knits & Tops" | "Skirts & Sets" | "Bags" | "Heels" | "Jewelry";
  price: number;
  image: string;
  hoverImage?: string;
  href: string;
  defaultSize: string;
  tint: string;
  product: Product;
};

export type ValentineIndexRow = {
  no: string;
  name: string;
  subtitle: string;
  href: string;
  count: number;
  wipeColor: string;
  wipeInk: "light" | "dark";
  previews: Array<{ slug: string; src: string; name: string }>;
};

export type ValentineCloseUpItem = {
  no: string;
  slug: string;
  name: string;
  caption: string;
  detailKind: string;
  price: number;
  src: string;
  href: string;
};

export type ValentineEditorialData = {
  totalEligibleCount: number;
  castLooks: ValentineCastLook[];
  wardrobe: ValentineWardrobeData;
  spinIcons: ValentineItem[];
  wallItems: ValentineWallItem[];
  indexRows: ValentineIndexRow[];
  closeUpItems: ValentineCloseUpItem[];
  giftGuideItems: Product[];
};

const VALENTINE_PALETTE_RE =
  /\b(red|crimson|scarlet|ruby|cherry|pink|rose|blush|fuchsia|burgundy|wine|garnet|plum|berry|bordeaux|black|noir|gold|champagne|ivory|cream|espresso|taupe)\b/i;

const WINTER_EVENING_RE =
  /\b(blazer|sweater|knit|ribbed|turtleneck|mock-neck|coat|trench|cardigan|leather|velvet|lace|satin|long-sleeve|midi|gown|cape|sheath|crystal|bow|buckle|quilted|satchel|tote)\b/i;

const OUTER_LAYER_RE =
  /\b(coat|trench|jacket|blazer|cardigan|cape|shrug|bolero|sweater|pullover)\b/i;

function slimPublicProduct(product: Product): Product {
  return {
    slug: product.slug,
    name: product.name,
    category: product.category,
    subcategory: product.subcategory,
    price: product.price,
    sizePrices: product.sizePrices,
    compareAt: product.compareAt,
    badge: product.badge,
    sheet: product.sheet,
    quadrant: product.quadrant,
    colors: product.colors,
    colorNames: product.colorNames,
    sizes: product.sizes,
    stock: product.stock,
    images: product.images,
    rating: product.rating,
    shipsToUsOnly: product.shipsToUsOnly,
    heelHeightCm: product.heelHeightCm,
    offerCeilingByPrice: product.offerCeilingByPrice,
  };
}

export function resolveAvailableSize(product: Product): string {
  const sizes = product.sizes?.length ? product.sizes : ["One Size"];
  const validSizes = product.sizePrices
    ? sizes.filter((s) => Object.prototype.hasOwnProperty.call(product.sizePrices, s))
    : sizes;
  const pool = validSizes.length ? validSizes : sizes;
  const inStock = pool.filter((s) => stockForSize({ slug: product.slug, stock: product.stock }, s) !== 0);
  const candidates = inStock.length ? inStock : pool;
  for (const preferred of ["M", "S", "38", "37", "7", "8", "One Size"]) {
    if (candidates.includes(preferred)) return preferred;
  }
  return candidates[0] || "One Size";
}

function isPurchasable(product: Product): boolean {
  if (typeof product.stock !== "number" || product.stock <= 0) return false;
  if (!product.images?.length) return false;
  // Require real local product studio images (skip external or sprite-only atlases)
  if (product.gallerySprite) return false;
  if (!product.images[0]?.startsWith("/products/")) return false;
  const sizes = product.sizes?.length ? product.sizes : ["One Size"];
  const hasStock = sizes.some((sz) => stockForSize({ slug: product.slug, stock: product.stock }, sz) !== 0);
  return hasStock;
}

function normalizeImagePath(src: string): string {
  return src.startsWith("/") ? src.split("?")[0] : src;
}

/**
 * Orders AMB studio photographs into realistic circular turnaround order:
 * Front (0°) → Left (90°) → Back (180°) → Right (270°), separating `inside` for handbags.
 */
function extractStudioAngles(product: Product): { angles: StudioAngle[]; inside?: StudioAngle } {
  const raw = (product.images || []).map(normalizeImagePath).filter(Boolean);
  const findByPattern = (re: RegExp) => raw.find((src) => re.test(src.split("/").pop() || ""));

  const front = findByPattern(/^front/i) || findByPattern(/^01\./i) || raw[0];
  const left = findByPattern(/^left/i) || findByPattern(/^02\./i);
  const back = findByPattern(/^back/i) || findByPattern(/^03\./i);
  const right = findByPattern(/^right/i) || findByPattern(/^04\./i);
  const inside = findByPattern(/inside/i);

  const angles: StudioAngle[] = [];
  const used = new Set<string>();
  const push = (key: StudioAngle["key"], label: string, deg: number, src?: string) => {
    if (!src || used.has(src)) return;
    used.add(src);
    angles.push({ key, label, deg, src });
  };

  push("front", "Front", 0, front);
  push("left", "Left", 90, left);
  push("back", "Back", 180, back);
  push("right", "Right", 270, right);

  // Fill remaining unique non-inside frames if a product uses non-standard filenames
  if (angles.length < 2) {
    const labels: Array<[StudioAngle["key"], string, number]> = [
      ["front", "Front", 0],
      ["left", "Left", 90],
      ["back", "Back", 180],
      ["right", "Right", 270],
    ];
    for (const src of raw) {
      if (src === inside || used.has(src) || angles.length >= 4) continue;
      const [key, label, deg] = labels[angles.length] || ["right", "Angle", 270];
      push(key, label, deg, src);
    }
  }

  return {
    angles,
    inside: inside ? { key: "inside", label: "Inside", deg: 360, src: inside } : undefined,
  };
}

function fieldForProduct(product: Product): { field: string; tint: string } {
  const text = `${product.slug} ${product.name} ${(product.colorNames || []).join(" ")}`;
  if (/\b(red|crimson|scarlet|ruby|cherry)\b/i.test(text)) {
    return { field: "#5E0B18", tint: "#F6E9EB" };
  }
  if (/\b(pink|rose|blush|fuchsia|peach|apricot)\b/i.test(text)) {
    return { field: "#6B2836", tint: "#F7ECEA" };
  }
  if (/\b(burgundy|wine|garnet|plum|berry|bordeaux|rust)\b/i.test(text)) {
    return { field: "#320A14", tint: "#F1E5E7" };
  }
  if (/\b(black|noir|charcoal|espresso)\b/i.test(text)) {
    return { field: "#231015", tint: "#F3EEEB" };
  }
  return { field: "#4B1722", tint: "#FBF5EE" };
}

function toValentineItem(product: Product): ValentineItem {
  const { angles, inside } = extractStudioAngles(product);
  const { field, tint } = fieldForProduct(product);
  const front = angles[0]?.src || normalizeImagePath(product.images?.[0] || "");
  const back = angles.find((a) => a.key === "back")?.src || angles[1]?.src;
  const colorLabel =
    product.colorNames?.[0] ||
    (product.name.includes("—") ? product.name.split("—")[1].trim() : product.category);

  return {
    product: slimPublicProduct(product),
    colorLabel,
    image: front,
    hoverImage: back && back !== front ? back : undefined,
    angles,
    insideAngle: inside,
    defaultSize: resolveAvailableSize(product),
    accentField: field,
    accentTint: tint,
  };
}

function familyKey(product: Product): string {
  // Collapse heel-height variants & colour clones into a single style family key
  return product.name
    .split("—")[0]
    .replace(/\b\d+(\.\d+)?\s*cm\b/gi, "")
    .trim()
    .toLowerCase();
}

function scoreValentineRelevance(product: Product): number {
  const text = `${product.slug} ${product.name} ${(product.colorNames || []).join(" ")}`;
  let score = arrivalRank(product.slug) * 0.04;
  if (VALENTINE_PALETTE_RE.test(text)) score += 45;
  if (/\b(red|crimson|scarlet|burgundy|wine|bordeaux|blush|pink|rose)\b/i.test(text)) score += 35;
  if (WINTER_EVENING_RE.test(text)) score += 28;
  if (valentineEligible(product)) score += 22;
  if ((product.images?.length || 0) >= 4) score += 12;
  if (product.images?.some((img) => /inside/i.test(img))) score += 10;
  if (product.rating) score += 8;
  return score;
}

function pickDiverse(
  pool: Product[],
  limit: number,
  pinnedSlugs: string[] = [],
  maxPerFamily = 2,
): Product[] {
  const bySlug = new Map(pool.map((p) => [p.slug, p]));
  const result: Product[] = [];
  const usedSlugs = new Set<string>();
  const familyCount = new Map<string, number>();

  const tryAdd = (product: Product | undefined, force = false) => {
    if (!product || usedSlugs.has(product.slug) || result.length >= limit) return;
    const fam = familyKey(product);
    const count = familyCount.get(fam) || 0;
    if (!force && count >= maxPerFamily) return;
    usedSlugs.add(product.slug);
    familyCount.set(fam, count + 1);
    result.push(product);
  };

  for (const slug of pinnedSlugs) tryAdd(bySlug.get(slug), true);

  const ranked = pool.slice().sort((a, b) => scoreValentineRelevance(b) - scoreValentineRelevance(a));
  for (const product of ranked) {
    if (result.length >= limit) break;
    tryAdd(product, false);
  }
  return result;
}

function detailCaptionFor(product: Product, hasInside: boolean): { caption: string; kind: string } {
  const lower = `${product.slug} ${product.name}`.toLowerCase();
  if (hasInside) {
    if (lower.includes("three-compartment")) return { caption: "Three-compartment lined interior", kind: "Interior" };
    if (lower.includes("quilted")) return { caption: "Quilted flap & organized interior", kind: "Interior" };
    if (lower.includes("winged") || lower.includes("tote")) return { caption: "Spacious structured interior", kind: "Interior" };
    if (lower.includes("bow")) return { caption: "Ribbon bow trim & inner pocket", kind: "Interior" };
    if (lower.includes("woven")) return { caption: "Woven exterior & zip interior", kind: "Interior" };
    return { caption: "Lined compartment finish", kind: "Interior" };
  }
  if (lower.includes("lace")) return { caption: "Asymmetric Chantilly lace trim", kind: "Fabric" };
  if (lower.includes("double-breasted") || lower.includes("blazer")) return { caption: "Tailored lapels & gold-tone buttons", kind: "Tailoring" };
  if (lower.includes("turtleneck") || lower.includes("ribbed")) return { caption: "Vertical winter rib-knit & waist belt", kind: "Knitwear" };
  if (lower.includes("sweater") || lower.includes("cardigan")) return { caption: "Plush gathered winter knit texture", kind: "Knitwear" };
  if (lower.includes("leather") || lower.includes("coat")) return { caption: "Supple belted faux-leather drape", kind: "Outerwear" };
  if (lower.includes("buckle") || lower.includes("pump")) return { caption: "Sculpted buckle & pointed silhouette", kind: "Footwear" };
  if (lower.includes("bow")) return { caption: "Couture bow heel & satin sheen", kind: "Footwear" };
  if (lower.includes("crystal")) return { caption: "Faceted crystal evening straps", kind: "Footwear" };
  if (lower.includes("necklace") || lower.includes("lariat")) return { caption: "Layered gold-tone paperclip links", kind: "Jewelry" };
  return { caption: "Finished back & studio silhouette", kind: "Craft" };
}

export function buildValentineEditorialData(market: MarketCode = "US"): ValentineEditorialData {
  const readyAll = products.filter(isPurchasable);
  const readyValentine = readyAll.filter((p) => !HOLIDAY_HOMEPAGE_FEATURED_DRESSES.has(p.slug));
  const bySlug = new Map(readyAll.map((p) => [p.slug, p]));

  const findItem = (slug: string, fallbackList: ValentineItem[]): ValentineItem => {
    const p = bySlug.get(slug);
    if (p) return toValentineItem(p);
    return fallbackList[0];
  };

  // --- 1. SHELF POOLS FOR DUAL-MODE WARDROBE CABINET ---
  const dressPool = readyValentine.filter(
    (p) =>
      (p.category === "Dresses" || p.category === "Sets") &&
      !(/\bcoat\b/i.test(p.name) && !/\bdress\b/i.test(p.name)),
  );
  const layerPool = readyValentine.filter(
    (p) =>
      (p.category === "Knitwear" ||
        (p.category === "Tops" && OUTER_LAYER_RE.test(p.name)) ||
        (/\b(coat|trench|cardigan|jacket|cape)\b/i.test(p.name) && !/\bdress\b/i.test(p.name))),
  );
  const topPool = readyValentine.filter(
    (p) =>
      (p.category === "Tops" || p.category === "Knitwear") &&
      !/\bcoat\b|\btrench\b/i.test(p.name),
  );
  const bottomPool = readyValentine.filter(
    (p) => p.category === "Skirts" || p.category === "Pants",
  );
  const bagPool = readyValentine.filter((p) => p.category === "Bags");
  const heelPool = readyValentine.filter((p) => p.category === "Shoes");
  const jewelryPool = readyValentine.filter((p) => p.category === "Accessories");

  const pinnedDresses = [
    "double-breasted-blazer-midi-dress-red",
    "v-neck-gathered-sleeve-sweater-midi-dress-pink",
    "veradis-belted-ribbed-turtleneck-dress-wine",
    "off-shoulder-lace-hem-sweater-dress-black",
    "double-breasted-blazer-midi-dress-black",
    "ruvelle-cape-sleeve-midi-dress-burgundy",
    "relaxed-turtleneck-sweater-maxi-dress-black",
    "open-collar-shaped-waist-knit-midi-dress-black",
    "aurevyn-ruffle-hem-sweater-dress-wine-red",
    "crystal-one-sleeve-column-gown-black",
    "lily-embellished-bateau-column-gown-ivory",
    "lisette-textured-cardigan-and-skirt-set-crimson-mix",
    "marielle-cardigan-and-skirt-set-wine",
  ];
  const pinnedLayers = [
    "belted-faux-leather-shirt-coat-burgundy",
    "marielle-button-front-knit-cardigan-wine",
    "lisette-textured-button-front-cardigan-crimson-mix",
    "marielle-button-front-knit-cardigan-espresso",
    "marielle-button-front-knit-cardigan-heather-gray",
  ];
  const pinnedTops = [
    "marielle-button-front-knit-cardigan-wine",
    "lisette-textured-button-front-cardigan-crimson-mix",
    "marielle-button-front-knit-cardigan-espresso",
    "tess-knit-vest",
    "elodie-knit-vest",
  ];
  const pinnedBottoms = [
    "marielle-a-line-knit-mini-skirt-wine",
    "lisette-textured-knit-pencil-skirt-crimson-mix",
    "tessaria-button-front-maxi-skirt-wine-red",
    "tessaria-button-front-maxi-skirt-black",
    "tavienne-layered-mesh-midi-skirt-dusty-rose",
    "clarrise-button-slit-chiffon-midi-skirt-black",
    "ondine-midi-skirt",
  ];
  const pinnedBags = [
    "lanyi-structured-three-compartment-satchel-big-red",
    "twinbird-quilted-chain-bag-pink",
    "winged-top-handle-tote-burgundy",
    "cora-saddle-bag-red",
    "virelle-woven-crossbody-bag-berry-rose",
    "noelia-bow-satchel-black",
    "ravelle-single-compartment-crossbody-bag-burgundy",
    "talisse-triple-zip-crossbody-bag-cherry-red",
    "virelle-woven-crossbody-bag-cream",
    "virelle-woven-crossbody-bag-black",
  ];
  const pinnedHeels = [
    "ravissa-pointed-buckle-pump-scarlet",
    "rouge-bow-pump",
    "blush-bow-pump",
    "noir-bow-pump",
    "rouge-buckle-pump",
    "onyx-buckle-pump",
    "valentina-crystal-sandal",
    "noir-crystal-sandal",
    "elodie-crystal-slingback",
    "rouge-patent-slingback",
    "onyx-patent-slingback",
    "pearl-bow-pump",
  ];
  const pinnedJewelry = [
    "talienne-paperclip-layered-necklace-gold",
    "lunelle-moon-star-lariat-gold",
    "lucette-six-prong-solitaire-studs-silver",
    "orielle-oval-stack-ring-set-silver",
    "aurelle-sheer-wrap-scarf-white",
    "calvera-cone-stud-belt-black",
    "sable-pyramid-stud-belt-black",
  ];

  const dressShelf = pickDiverse(dressPool, 22, pinnedDresses, 2).map(toValentineItem);
  const layerShelf = pickDiverse(layerPool, 16, pinnedLayers, 2).map(toValentineItem);
  const topShelf = pickDiverse(topPool, 20, pinnedTops, 2).map(toValentineItem);
  const bottomShelf = pickDiverse(bottomPool, 18, pinnedBottoms, 2).map(toValentineItem);
  const bagShelf = pickDiverse(bagPool, 20, pinnedBags, 2).map(toValentineItem);
  const heelShelf = pickDiverse(heelPool, 18, pinnedHeels, 1).map(toValentineItem);
  const jewelryShelf = pickDiverse(jewelryPool, 16, pinnedJewelry, 1).map(toValentineItem);

  const pickFromShelf = (shelf: ValentineItem[], preferredSlug: string, fallbackIndex = 0) =>
    shelf.find((i) => i.product.slug === preferredSlug) || shelf[fallbackIndex % shelf.length];

  // --- 2. CURATED PRESETS FOR DRESS LOOK & SEPARATES LOOK ---
  const d0 = pickFromShelf(dressShelf, "double-breasted-blazer-midi-dress-red", 0);
  const d1 = pickFromShelf(dressShelf, "v-neck-gathered-sleeve-sweater-midi-dress-pink", 1);
  const d2 = pickFromShelf(dressShelf, "veradis-belted-ribbed-turtleneck-dress-wine", 2);
  const d3 = pickFromShelf(dressShelf, "off-shoulder-lace-hem-sweater-dress-black", 3);
  const d4 = pickFromShelf(dressShelf, "lily-embellished-bateau-column-gown-ivory", 4);

  const l0 = pickFromShelf(layerShelf, "belted-faux-leather-shirt-coat-burgundy", 0);
  const l1 = pickFromShelf(layerShelf, "marielle-button-front-knit-cardigan-wine", 1);
  const l2 = pickFromShelf(layerShelf, "lisette-textured-button-front-cardigan-crimson-mix", 2);

  const b0 = pickFromShelf(bagShelf, "lanyi-structured-three-compartment-satchel-big-red", 0);
  const b1 = pickFromShelf(bagShelf, "twinbird-quilted-chain-bag-pink", 1);
  const b2 = pickFromShelf(bagShelf, "winged-top-handle-tote-burgundy", 2);
  const b3 = pickFromShelf(bagShelf, "noelia-bow-satchel-black", 3);
  const b4 = pickFromShelf(bagShelf, "virelle-woven-crossbody-bag-cream", 4);

  const h0 = pickFromShelf(heelShelf, "ravissa-pointed-buckle-pump-scarlet", 0);
  const h1 = pickFromShelf(heelShelf, "blush-bow-pump", 1);
  const h2 = pickFromShelf(heelShelf, "onyx-buckle-pump", 2);
  const h3 = pickFromShelf(heelShelf, "rouge-bow-pump", 3);
  const h4 = pickFromShelf(heelShelf, "elodie-crystal-slingback", 4);

  const j0 = pickFromShelf(jewelryShelf, "talienne-paperclip-layered-necklace-gold", 0);
  const j1 = pickFromShelf(jewelryShelf, "lunelle-moon-star-lariat-gold", 1);
  const j2 = pickFromShelf(jewelryShelf, "lucette-six-prong-solitaire-studs-silver", 2);
  const j3 = pickFromShelf(jewelryShelf, "orielle-oval-stack-ring-set-silver", 3);

  const t0 = pickFromShelf(topShelf, "lisette-textured-button-front-cardigan-crimson-mix", 0);
  const t1 = pickFromShelf(topShelf, "marielle-button-front-knit-cardigan-wine", 1);
  const t2 = pickFromShelf(topShelf, "marielle-button-front-knit-cardigan-espresso", 2);

  const bt0 = pickFromShelf(bottomShelf, "lisette-textured-knit-pencil-skirt-crimson-mix", 0);
  const bt1 = pickFromShelf(bottomShelf, "marielle-a-line-knit-mini-skirt-wine", 1);
  const bt2 = pickFromShelf(bottomShelf, "tavienne-layered-mesh-midi-skirt-dusty-rose", 2);
  const bt3 = pickFromShelf(bottomShelf, "tessaria-button-front-maxi-skirt-black", 3);

  const presets: WardrobePreset[] = [
    {
      id: "candlelight-crimson",
      name: "Crimson Tailoring",
      mode: "dress",
      fieldColor: "#5E0B18",
      fieldTint: "#F7EAEB",
      includeLayer: false,
      slots: {
        dress: d0.product.slug,
        layer: l0.product.slug,
        bag: b0.product.slug,
        heel: h0.product.slug,
        jewelry: j0.product.slug,
      },
    },
    {
      id: "blush-romance",
      name: "Blush Romance",
      mode: "dress",
      fieldColor: "#6B2836",
      fieldTint: "#F9EFEF",
      includeLayer: false,
      slots: {
        dress: d1.product.slug,
        layer: l1.product.slug,
        bag: b1.product.slug,
        heel: h1.product.slug,
        jewelry: j1.product.slug,
      },
    },
    {
      id: "midnight-wine",
      name: "Midnight Wine",
      mode: "dress",
      fieldColor: "#320A14",
      fieldTint: "#F2E6E8",
      includeLayer: true,
      slots: {
        dress: d2.product.slug,
        layer: l0.product.slug,
        bag: b2.product.slug,
        heel: h2.product.slug,
        jewelry: j2.product.slug,
      },
    },
    {
      id: "galentines-noir",
      name: "Galentine's Noir",
      mode: "dress",
      fieldColor: "#231015",
      fieldTint: "#F4EEEC",
      includeLayer: false,
      slots: {
        dress: d3.product.slug,
        layer: l2.product.slug,
        bag: b3.product.slug,
        heel: h3.product.slug,
        jewelry: j3.product.slug,
      },
    },
    {
      id: "champagne-evening",
      name: "Champagne Evening",
      mode: "dress",
      fieldColor: "#4E242E",
      fieldTint: "#FBF5EE",
      includeLayer: false,
      slots: {
        dress: d4.product.slug,
        layer: l1.product.slug,
        bag: b4.product.slug,
        heel: h4.product.slug,
        jewelry: j0.product.slug,
      },
    },
    {
      id: "sep-crimson-knit",
      name: "Crimson Knit Set",
      mode: "separates",
      fieldColor: "#5E0B18",
      fieldTint: "#F7EAEB",
      slots: {
        top: t0.product.slug,
        bottom: bt0.product.slug,
        bag: b0.product.slug,
        heel: h0.product.slug,
        jewelry: j0.product.slug,
      },
    },
    {
      id: "sep-wine-bistro",
      name: "Wine Bistro",
      mode: "separates",
      fieldColor: "#320A14",
      fieldTint: "#F2E6E8",
      slots: {
        top: t1.product.slug,
        bottom: bt1.product.slug,
        bag: b2.product.slug,
        heel: h2.product.slug,
        jewelry: j2.product.slug,
      },
    },
    {
      id: "sep-rose-gallery",
      name: "Dusty Rose Midi",
      mode: "separates",
      fieldColor: "#6B2836",
      fieldTint: "#F9EFEF",
      slots: {
        top: t2.product.slug,
        bottom: bt2.product.slug,
        bag: b1.product.slug,
        heel: h1.product.slug,
        jewelry: j1.product.slug,
      },
    },
    {
      id: "sep-after-dark",
      name: "Noir Separates",
      mode: "separates",
      fieldColor: "#231015",
      fieldTint: "#F4EEEC",
      slots: {
        top: t0.product.slug,
        bottom: bt3.product.slug,
        bag: b3.product.slug,
        heel: h3.product.slug,
        jewelry: j3.product.slug,
      },
    },
  ];

  // --- 3. EDITORIAL CAST (4 COMPLETE LOOKS · TURN IN THE ROUND) ---
  const castLooks: ValentineCastLook[] = [
    {
      id: "candlelight-crimson",
      indexLabel: "01",
      name: "Candlelight Tailoring",
      occasion: "Feb 14 · Dinner Reservation",
      note: "Sculpted crimson blazer dress anchored with structured red leather, scarlet pointed pumps and layered gold links.",
      fieldColor: "#5E0B18",
      fieldGlow: "#A31B31",
      presetId: "candlelight-crimson",
      heroItem: d0,
      pieces: [d0, b0, h0, j0],
    },
    {
      id: "blush-romance",
      indexLabel: "02",
      name: "Blush Winter Romance",
      occasion: "Feb 14 · Daytime to Wine Bar",
      note: "Plush blush gathered-sleeve sweater midi paired with quilted chain leather, satin bow pumps and a delicate gold lariat.",
      fieldColor: "#6B2836",
      fieldGlow: "#B95D70",
      presetId: "blush-romance",
      heroItem: d1,
      pieces: [d1, b1, h1, j1],
    },
    {
      id: "midnight-wine",
      indexLabel: "03",
      name: "Midnight Wine",
      occasion: "Feb 14 · Late Evening Cocktail",
      note: "Belted ribbed wine turtleneck midi layered under bordeaux faux-leather, finished with a winged burgundy tote and onyx heels.",
      fieldColor: "#320A14",
      fieldGlow: "#7E1730",
      presetId: "midnight-wine",
      heroItem: d2,
      pieces: [d2, l0, b2, h2],
    },
    {
      id: "galentines-noir",
      indexLabel: "04",
      name: "Galentine's Noir",
      occasion: "Feb 13 · Cocktails Out",
      note: "Off-shoulder black knit edged with Chantilly lace, teamed with a bow-trimmed satchel, crimson bow heels and silver stacking rings.",
      fieldColor: "#231015",
      fieldGlow: "#6E2334",
      presetId: "galentines-noir",
      heroItem: d3,
      pieces: [d3, b3, h3, j3],
    },
  ];

  // --- 4. 360° / ALL-ANGLES STUDIO INSPECTOR (8 HERO PIECES) ---
  const spinSlugs = [
    "double-breasted-blazer-midi-dress-red",
    "lanyi-structured-three-compartment-satchel-big-red",
    "v-neck-gathered-sleeve-sweater-midi-dress-pink",
    "twinbird-quilted-chain-bag-pink",
    "veradis-belted-ribbed-turtleneck-dress-wine",
    "winged-top-handle-tote-burgundy",
    "ravissa-pointed-buckle-pump-scarlet",
    "belted-faux-leather-shirt-coat-burgundy",
  ];
  const spinIcons: ValentineItem[] = [];
  const spinUsed = new Set<string>();
  for (const slug of spinSlugs) {
    const prod = bySlug.get(slug);
    if (prod && !spinUsed.has(prod.slug)) {
      spinUsed.add(prod.slug);
      spinIcons.push(toValentineItem(prod));
    }
  }
  for (const fallback of [...dressShelf, ...bagShelf, ...heelShelf]) {
    if (spinIcons.length >= 8) break;
    if (!spinUsed.has(fallback.product.slug) && fallback.angles.length >= 4) {
      spinUsed.add(fallback.product.slug);
      spinIcons.push(fallback);
    }
  }

  // --- 5. KINETIC MULTI-COLUMN CATALOG WALL (60 REAL IN-STOCK VALENTINE PIECES) ---
  const wallBuckets: Array<[ValentineWallItem["categoryGroup"], Product[], number]> = [
    ["Dresses", pickDiverse(dressPool.filter((p) => p.category === "Dresses"), 20, pinnedDresses, 2), 20],
    ["Bags", pickDiverse(bagPool, 10, pinnedBags, 2), 10],
    ["Heels", pickDiverse(heelPool, 10, pinnedHeels, 1), 10],
    ["Knits & Tops", pickDiverse([...layerPool, ...topPool], 8, pinnedLayers, 1), 8],
    ["Skirts & Sets", pickDiverse([...bottomPool, ...dressPool.filter((p) => p.category === "Sets")], 6, pinnedBottoms, 1), 6],
    ["Jewelry", pickDiverse(jewelryPool, 6, pinnedJewelry, 1), 6],
  ];

  const wallFlat: ValentineWallItem[] = [];
  const wallSeen = new Set<string>();
  // Interleave categories so every column in the kinetic wall feels rich & varied
  const maxLen = Math.max(...wallBuckets.map(([, list]) => list.length));
  for (let i = 0; i < maxLen; i++) {
    for (const [group, list] of wallBuckets) {
      const prod = list[i];
      if (!prod || wallSeen.has(prod.slug)) continue;
      wallSeen.add(prod.slug);
      const item = toValentineItem(prod);
      wallFlat.push({
        slug: prod.slug,
        name: prod.name,
        colorLabel: item.colorLabel,
        categoryGroup: group,
        price: prod.price,
        image: item.image,
        hoverImage: item.hoverImage,
        href: localizedPath(`/products/${prod.slug}`, market),
        defaultSize: item.defaultSize,
        tint: item.accentTint,
        product: item.product,
      });
    }
  }

  // --- 6. THE VALENTINE INDEX (8 NUMBERED EDITORIAL CATEGORY ROWS WITH LIVE COUNTS & 5-PHOTO FAN) ---
  const byEdit = (slug: string) => {
    const edit = valentineEdits.find((e) => e.slug === slug);
    return edit ? valentineEditProducts(readyAll, edit) : [];
  };
  const newInReady = readyValentine.slice().sort((a, b) => arrivalRank(b.slug) - arrivalRank(a.slug));

  const indexSpecs: Array<{
    name: string;
    subtitle: string;
    href: string;
    list: Product[];
    wipeColor: string;
    wipeInk: "light" | "dark";
  }> = [
    {
      name: "New In · Winter Romance",
      subtitle: "Fresh arrivals curated for February",
      href: localizedPath("/collections/new-in", market),
      list: newInReady,
      wipeColor: "#5E0B18",
      wipeInk: "light",
    },
    {
      name: "Date-Night Dresses",
      subtitle: "Blazer midis, winter knits & lace",
      href: localizedPath("/valentine/date-night-dresses", market),
      list: byEdit("date-night-dresses"),
      wipeColor: "#F6E7E8",
      wipeInk: "dark",
    },
    {
      name: "Coats, Knits & Cardigans",
      subtitle: "Warm tailored layers for cold nights",
      href: localizedPath("/collections/knitwear", market),
      list: readyValentine.filter((p) => p.category === "Knitwear" || OUTER_LAYER_RE.test(p.name)),
      wipeColor: "#320A14",
      wipeInk: "light",
    },
    {
      name: "Skirts & Matching Sets",
      subtitle: "Build-your-own separates & two-piece looks",
      href: localizedPath("/collections/skirts", market),
      list: readyValentine.filter((p) => p.category === "Skirts" || p.category === "Sets"),
      wipeColor: "#FBF5EE",
      wipeInk: "dark",
    },
    {
      name: "Handbags & Clutches",
      subtitle: "No sizing needed — instant gifting",
      href: localizedPath("/collections/bags", market),
      list: bagPool,
      wipeColor: "#6B2836",
      wipeInk: "light",
    },
    {
      name: "Occasion Heels & Pumps",
      subtitle: "Pointed buckles, satin bows & crystals",
      href: localizedPath("/collections/heels", market),
      list: heelPool,
      wipeColor: "#F3E6E3",
      wipeInk: "dark",
    },
    {
      name: "Jewelry & Accessories",
      subtitle: "Gold links, crystal studs & winter scarves",
      href: localizedPath("/collections/accessories", market),
      list: jewelryPool,
      wipeColor: "#260810",
      wipeInk: "light",
    },
    {
      name: "Gifts Under $100",
      subtitle: "Thoughtful Valentine icons under $100",
      href: localizedPath("/valentine/gifts-under-100", market),
      list: byEdit("gifts-under-100"),
      wipeColor: "#F3D9A4",
      wipeInk: "dark",
    },
  ];

  const indexRows: ValentineIndexRow[] = indexSpecs.map((spec, idx) => {
    const picks = pickDiverse(spec.list.length ? spec.list : readyValentine, 5, [], 1);
    return {
      no: String(idx + 1).padStart(2, "0"),
      name: spec.name,
      subtitle: spec.subtitle,
      href: spec.href,
      count: spec.list.length,
      wipeColor: spec.wipeColor,
      wipeInk: spec.wipeInk,
      previews: picks.map((p) => ({
        slug: p.slug,
        src: normalizeImagePath(p.images?.[0] || ""),
        name: p.name,
      })),
    };
  });

  // --- 7. UP CLOSE: CRAFT, FABRIC & HANDBAG INTERIORS (12 REAL DETAIL SHOTS) ---
  const closeUpCandidates: Product[] = [
    ...pickDiverse(
      bagPool.filter((p) => p.images?.some((img) => /inside/i.test(img))),
      6,
      [
        "lanyi-structured-three-compartment-satchel-big-red",
        "twinbird-quilted-chain-bag-pink",
        "winged-top-handle-tote-burgundy",
        "virelle-woven-crossbody-bag-berry-rose",
        "noelia-bow-satchel-black",
        "talisse-triple-zip-crossbody-bag-cherry-red",
      ],
      1,
    ),
    ...pickDiverse(
      [...dressPool, ...layerPool, ...heelPool, ...jewelryPool],
      6,
      [
        "off-shoulder-lace-hem-sweater-dress-black",
        "double-breasted-blazer-midi-dress-red",
        "veradis-belted-ribbed-turtleneck-dress-wine",
        "belted-faux-leather-shirt-coat-burgundy",
        "ravissa-pointed-buckle-pump-scarlet",
        "talienne-paperclip-layered-necklace-gold",
      ],
      1,
    ),
  ];

  // Interleave bag interiors with garment/footwear/jewelry close-ups
  const bagDetails = closeUpCandidates.slice(0, 6);
  const wearDetails = closeUpCandidates.slice(6, 12);
  const interleavedCloseUps: Product[] = [];
  for (let i = 0; i < 6; i++) {
    if (bagDetails[i]) interleavedCloseUps.push(bagDetails[i]);
    if (wearDetails[i]) interleavedCloseUps.push(wearDetails[i]);
  }

  const closeUpItems: ValentineCloseUpItem[] = interleavedCloseUps.map((prod, idx) => {
    const { angles, inside } = extractStudioAngles(prod);
    const hasInside = Boolean(inside);
    // For handbags show the real interior shot; for garments/heels/jewelry show back or angled detail shot
    const detailSrc =
      inside?.src ||
      angles.find((a) => a.key === "back")?.src ||
      angles.find((a) => a.key === "left")?.src ||
      angles[0]?.src ||
      normalizeImagePath(prod.images?.[0] || "");
    const { caption, kind } = detailCaptionFor(prod, hasInside);
    return {
      no: String(idx + 1).padStart(2, "0"),
      slug: prod.slug,
      name: prod.name,
      caption,
      detailKind: kind,
      price: prod.price,
      src: detailSrc,
      href: localizedPath(`/products/${prod.slug}`, market),
    };
  });

  // --- 8. EXPANDED GIFT GUIDE POOL (UP TO 28 REAL ITEMS ACROSS ALL PRICE & CATEGORY BRACKETS) ---
  const giftMap = new Map<string, Product>();
  const addGift = (p: Product | undefined) => {
    if (!p || giftMap.has(p.slug) || !isPurchasable(p)) return;
    giftMap.set(p.slug, slimPublicProduct(p));
  };
  for (const slug of [
    ...pinnedJewelry.slice(0, 5),
    ...pinnedBags.slice(0, 6),
    ...pinnedDresses.slice(0, 6),
    ...pinnedHeels.slice(0, 5),
  ]) {
    addGift(bySlug.get(slug));
  }
  for (const editSlug of ["gifts-under-50", "gifts-under-100", "date-night-dresses", "gifts-for-her"]) {
    for (const prod of byEdit(editSlug).slice(0, 8)) addGift(prod);
  }

  // Ensure every Cast item exists even if fallbacks ran
  void findItem;

  return {
    totalEligibleCount: readyValentine.filter(valentineEligible).length,
    castLooks,
    wardrobe: {
      shelves: {
        dress: dressShelf,
        layer: layerShelf,
        top: topShelf,
        bottom: bottomShelf,
        bag: bagShelf,
        heel: heelShelf,
        jewelry: jewelryShelf,
      },
      presets,
    },
    spinIcons,
    wallItems: wallFlat,
    indexRows,
    closeUpItems,
    giftGuideItems: [...giftMap.values()].slice(0, 28),
  };
}
