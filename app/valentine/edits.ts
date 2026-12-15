import type { Product } from "../data";
import { discountTiers } from "../commerce";
import { protectMargin } from "../profitability";
import { arrivalRank } from "../storefront-products";

// Coleções reais de Valentine's Day (EUA · inverno de janeiro/fevereiro).
// Priorizam os novos looks de outono/inverno recém-adicionados em New In e evitam repetir os vestidos da HolidayHome.
export type ValentineEdit = {
  slug: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  match: (product: Product) => boolean;
};

const topSpendPercent = discountTiers.at(-1)!.percent;

/** Vestidos já usados em destaque na vitrine atual (HolidayHome / Home) para não repetir protagonismo. */
export const HOLIDAY_HOMEPAGE_FEATURED_DRESSES = new Set([
  "bellora-slit-slip-maxi-dress-red",
  "evelisse-cowl-neck-velvet-mini-dress-burgundy-style-23",
  "evelisse-cowl-neck-velvet-mini-dress-emerald-style-07",
  "auralie-open-back-sequin-mini-dress-smoked-bronze",
  "celianne-lace-trim-sequin-slip-mini-dress-garnet-rose",
  "ameixa-velvet-cowl-dress",
  "fio-dourado-swing-midi-dress",
  "calla-maxi-dress",
  "prado-vneck-print-midi-dress",
]);

export function valentineEligible(product: Product): boolean {
  return (
    typeof product.stock === "number" &&
    product.stock > 0 &&
    Boolean(product.images?.length) &&
    !HOLIDAY_HOMEPAGE_FEATURED_DRESSES.has(product.slug) &&
    protectMargin(product, topSpendPercent).approvedPercent >= topSpendPercent
  );
}

const textOf = (p: Product) => `${p.slug} ${p.name} ${(p.colorNames || []).join(" ")}`;
const isCrimson = (p: Product) => /\b(red|crimson|scarlet|ruby|cherry)\b/i.test(textOf(p));
const isBlush = (p: Product) => /\b(pink|rose|blush|fuchsia|peach|apricot)\b/i.test(textOf(p));
const isBurgundy = (p: Product) => /\b(burgundy|wine|garnet|plum|berry|bordeaux|rust)\b/i.test(textOf(p));
const isFallWinterEvening = (p: Product) =>
  /\b(blazer|sweater|knit|ribbed|turtleneck|mock-neck|coat|leather|velvet|lace|satin|long-sleeve|midi|gown)\b/i.test(
    textOf(p),
  );
const isAfterDarkNoir = (p: Product) =>
  /\bblack\b/i.test(textOf(p)) && /\b(lace|blazer|knit|turtleneck|gown|sheath|eyelet|crystal)\b/i.test(textOf(p));
const isGiftable = (p: Product) =>
  p.category === "Bags" ||
  p.category === "Accessories" ||
  p.category === "Shoes" ||
  p.category === "Dresses" ||
  p.category === "Tops" ||
  p.category === "Knitwear" ||
  p.category === "Sets";

export const valentineEdits: ValentineEdit[] = [
  {
    slug: "crimson-edit",
    eyebrow: "VALENTINE'S DAY · MOOD 01",
    title: "The Crimson Edit",
    subtitle: "Sculpted red blazer dresses, winter tailoring, scarlet leather bags and pointed pumps for February 14.",
    match: (p) =>
      (p.category === "Dresses" || p.category === "Sets" || p.category === "Tops" || p.category === "Bags" || p.category === "Shoes") &&
      isCrimson(p),
  },
  {
    slug: "blush-rose",
    eyebrow: "VALENTINE'S DAY · MOOD 02",
    title: "Blush & Rose Knits",
    subtitle: "Gathered-sleeve blush sweater midis, soft pink knitwear, quilted chain bags and romantic winter layers.",
    match: (p) =>
      (p.category === "Dresses" || p.category === "Knitwear" || p.category === "Playsuits" || p.category === "Tops" || p.category === "Bags" || p.category === "Shoes") &&
      isBlush(p),
  },
  {
    slug: "midnight-velvet",
    eyebrow: "VALENTINE'S DAY · MOOD 03",
    title: "Wine & Bordeaux",
    subtitle: "Belted wine rib-knit midis, bordeaux leather trench coats, cable-knit sweater dresses and winged totes.",
    match: (p) =>
      (p.category === "Dresses" || p.category === "Sets" || p.category === "Tops" || p.category === "Knitwear" || p.category === "Bags") &&
      isBurgundy(p),
  },
  {
    slug: "date-night-dresses",
    eyebrow: "FEBRUARY 14 · WINTER DATE NIGHT",
    title: "Date-Night Dresses",
    subtitle: "Long-sleeve blazer midis, belted rib-knit turtlenecks, lace-hem sweater dresses and evening silhouettes.",
    match: (p) =>
      (p.category === "Dresses" || p.category === "Sets") &&
      (isCrimson(p) || isBlush(p) || isBurgundy(p) || isAfterDarkNoir(p)) &&
      (isFallWinterEvening(p) || isCrimson(p) || isBurgundy(p)),
  },
  {
    slug: "galentines",
    eyebrow: "FEBRUARY 13 · GALENTINE'S NIGHT",
    title: "Galentine's Out",
    subtitle: "Off-shoulder lace-hem sweater dresses, fuchsia rib knits, blazer minis and quilted chain bags for cocktails.",
    match: (p) =>
      ((p.category === "Dresses" || p.category === "Sets" || p.category === "Playsuits" || p.category === "Tops") &&
        (isBlush(p) || isCrimson(p) || isAfterDarkNoir(p))) ||
      (p.category === "Bags" && (isBlush(p) || isCrimson(p))),
  },
  {
    slug: "bow-heels-and-bags",
    eyebrow: "THE FINISHING TOUCH",
    title: "Bags & Occasion Heels",
    subtitle: "Quilted blush chain bags, burgundy winged totes, crimson bucket bags and scarlet pointed pumps.",
    match: (p) =>
      (p.category === "Bags" || p.category === "Shoes") &&
      (isCrimson(p) || isBlush(p) || isBurgundy(p) || /bow|pump|evening|clutch|buckle|chain|winged/i.test(textOf(p))),
  },
  {
    slug: "gifts-under-50",
    eyebrow: "VALENTINE GIFT GUIDE",
    title: "Gifts Under $50",
    subtitle: "Gold layered necklaces, lace-detail minis, scarves and thoughtful Valentine pieces under $50.",
    match: (p) => isGiftable(p) && p.price < 50,
  },
  {
    slug: "gifts-under-100",
    eyebrow: "VALENTINE GIFT GUIDE",
    title: "Gifts Under $100",
    subtitle: "Red double-breasted blazer midis, lace-hem sweater dresses, quilted pink chain bags and knitwear under $100.",
    match: (p) =>
      isGiftable(p) &&
      p.price < 100 &&
      (isCrimson(p) || isBlush(p) || isBurgundy(p) || isAfterDarkNoir(p) || p.category === "Bags" || p.category === "Shoes" || p.category === "Accessories"),
  },
  {
    slug: "gifts-for-her",
    eyebrow: "VALENTINE GIFT GUIDE",
    title: "Gifts She'll Keep",
    subtitle: "Handbags, pointed heels and jewelry chosen to arrive ready to wear — zero dress-sizing guesswork.",
    match: (p) => p.category === "Bags" || p.category === "Shoes" || p.category === "Accessories",
  },
];

export function valentineEditProducts(all: Product[], edit: ValentineEdit): Product[] {
  return all
    .filter((p) => valentineEligible(p) && edit.match(p))
    .sort((a, b) => arrivalRank(b.slug) - arrivalRank(a.slug));
}

export function allValentineProducts(all: Product[]): Product[] {
  const seen = new Set<string>();
  const ordered: Product[] = [];
  for (const edit of valentineEdits.slice(0, 6)) {
    for (const product of valentineEditProducts(all, edit)) {
      if (!seen.has(product.slug)) {
        seen.add(product.slug);
        ordered.push(product);
      }
    }
  }
  return ordered;
}

export function findValentineEdit(slug: string): ValentineEdit | undefined {
  return valentineEdits.find((edit) => edit.slug === slug);
}
