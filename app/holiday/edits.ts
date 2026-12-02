import type { Product } from "../data";

// Coleções das promoções do layout de fim de ano. Filtram o catálogo real: preço, estoque e foto vêm de data.ts.
export type HolidayEdit = {
  slug: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  match: (product: Product) => boolean;
};

const inStock = (p: Product) => typeof p.stock === "number" && p.stock > 0 && Boolean(p.images?.length);
const giftable = (p: Product) => p.category === "Bags" || p.category === "Accessories" || p.category === "Knitwear" || p.category === "Dresses" || p.category === "Tops" || p.category === "Shoes";

export const holidayEdits: HolidayEdit[] = [
  { slug: "velvet", eyebrow: "THE HOLIDAY EDIT", title: "Velvet Season", subtitle: "Emerald, burgundy, plum and black velvet with soft cowl necklines.", match: (p) => /velvet/i.test(p.name) },
  { slug: "sequins", eyebrow: "NEW YEAR'S EVE", title: "Sequins for Midnight", subtitle: "Open backs, slip straps and gowns that catch the light.", match: (p) => p.category === "Dresses" && /sequin|glitter|metallic|sparkle/i.test(p.name) },
  { slug: "satin", eyebrow: "THE HOLIDAY EDIT", title: "Satin, Softly", subtitle: "Liquid satin midis, maxis, blouses and skirts for dinner and beyond.", match: (p) => /satin/i.test(p.name) },
  { slug: "party-dresses", eyebrow: "DRESSED FOR THE CALENDAR", title: "Party Dresses", subtitle: "Velvet, satin and sequins for every invitation of the season.", match: (p) => p.category === "Dresses" && /satin|gown|velvet|sequin|glitter|metallic|slit|cowl|corset|halter/i.test(p.name) },
  { slug: "office-party", eyebrow: "THE OFFICE PARTY", title: "Office Party, Sorted", subtitle: "Polished satin blouses, midi skirts and easy dresses, from the desk to the dance floor.", match: (p) => (p.category === "Tops" || p.category === "Skirts" || p.category === "Sets" || p.category === "Pants") && /satin|blouse|midi|tailored|pleat|wide.?leg/i.test(p.name) || (p.category === "Dresses" && /midi/i.test(p.name) && p.price < 90) },
  { slug: "gifts-under-50", eyebrow: "THE GIFT GUIDE", title: "Gifts Under $50", subtitle: "Thoughtful pieces she'll actually wear.", match: (p) => giftable(p) && p.price < 50 },
  { slug: "gifts-under-100", eyebrow: "THE GIFT GUIDE", title: "Gifts Under $100", subtitle: "Velvet, satin, bags and statement pieces under $100.", match: (p) => giftable(p) && p.price < 100 },
  { slug: "gifts-100-and-up", eyebrow: "THE GIFT GUIDE", title: "Gifts $100 & Up", subtitle: "Bags, gowns and the pieces she'll keep for years.", match: (p) => giftable(p) && p.price >= 100 },
  { slug: "gifts-for-her", eyebrow: "THE GIFT GUIDE", title: "Gifts She'll Keep", subtitle: "Bags, shoes and accessories chosen to be given.", match: (p) => p.category === "Bags" || p.category === "Accessories" || p.category === "Shoes" },
];

export function holidayEditProducts(all: Product[], edit: HolidayEdit) {
  return all.filter((p) => inStock(p) && edit.match(p));
}

export function findHolidayEdit(slug: string) {
  return holidayEdits.find((edit) => edit.slug === slug);
}
