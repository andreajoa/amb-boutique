import type { MetadataRoute } from "next";
import { categoryPages, products, type Product } from "./data";
import { stories } from "./journal/data";
import { guides } from "./guides/data";
import { guideProducts } from "./guides/select";
import { holidayEditProducts, holidayEdits } from "./holiday/edits";
import { valentineEditProducts, valentineEdits } from "./valentine/edits";
import { shipToPages } from "./ship-to/data";
import { SITE_URL as base, absoluteUrl } from "./site";
import { countryMarkets, localizedPath } from "./market-path";

// lastmod só com data verdadeira: o Google ignora lastmod que muda sem a página mudar.
const policiesModified = new Date("2026-10-01T00:00:00.000Z");
const catalogueFallback = new Date("2026-08-24T00:00:00.000Z");
const shipToReviewed = new Date("2026-12-15T00:00:00.000Z");

function indexableImages(images?: string[]) {
  return (images || [])
    .filter((image) => /\.(webp|png|jpe?g)(\?.*)?$/i.test(image))
    .map(absoluteUrl)
    .slice(0, 8);
}

/** As fotos levam ?v=AAAAMMDD quando a galeria é publicada/trocada; é a data real da última mudança da peça. */
function productModified(product: Product) {
  const stamps = (product.images || [])
    .map((image) => /[?&]v=(\d{4})(\d{2})(\d{2})/.exec(image))
    .filter((match): match is RegExpExecArray => Boolean(match))
    .map((match) => Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    .filter((time) => Number.isFinite(time) && time <= Date.now());
  return stamps.length ? new Date(Math.max(...stamps)) : catalogueFallback;
}

const latest = (dates: Date[]) => new Date(Math.max(catalogueFallback.getTime(), ...dates.map((date) => date.getTime())));

/** Páginas que existem também em /ca, /uk, /au, /nz (o hreflang fica no HTML de cada uma). */
function countryEntries(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const localizable = /^\/(?:$|collections(?:\/[^/]+)?$|products\/[^/]+$|guides(?:\/[^/]+)?$)/;
  const usOnlyPaths = new Set(products.filter((product) => product.shipsToUsOnly).map(({ slug }) => `/products/${slug}`));
  return entries.flatMap((entry) => {
    const path = entry.url.slice(base.length) || "/";
    if (!localizable.test(path) || path === "/collections/new-in" || usOnlyPaths.has(path)) return [];
    return countryMarkets.map((market) => ({
      url: `${base}${localizedPath(path, market)}`,
      lastModified: entry.lastModified,
      changeFrequency: entry.changeFrequency,
      priority: typeof entry.priority === "number" ? Math.max(.4, entry.priority - .1) : .6,
    }));
  });
}

export default function sitemap(): MetadataRoute.Sitemap {
  const live = products.filter((product) => typeof product.stock === "number" && product.stock > 0);
  const catalogueModified = latest(live.map(productModified));
  const policyPages = ["/about", "/contact", "/faq", "/shipping", "/returns", "/privacy", "/terms", "/cookies", "/accessibility", "/size-guide"];
  const shopPages = ["", "/collections", "/collections/new-in", "/sale", "/holiday", "/valentine", "/fit-finder", "/gift-cards", "/journal", "/guides"];

  const entries: MetadataRoute.Sitemap = [
    ...shopPages.map((path) => ({
      url: `${base}${path}`,
      lastModified: path === "/guides" ? latest(guides.map((guide) => new Date(`${guide.reviewed}T00:00:00Z`))) : catalogueModified,
      changeFrequency: path === "" ? "daily" as const : "weekly" as const,
      priority: path === "" ? 1 : path === "/collections" ? .9 : .7,
      ...(path === "" ? { images: [1, 2, 3, 4].map((index) => `${base}/images/hero-0${index}.webp`) } : {}),
    })),
    ...policyPages.map((path) => ({ url: `${base}${path}`, lastModified: policiesModified, changeFrequency: "monthly" as const, priority: .5 })),
    ...shipToPages.map((page) => ({ url: `${base}/ship-to/${page.slug}`, lastModified: shipToReviewed, changeFrequency: "monthly" as const, priority: .7 })),
    ...guides.filter((guide) => guideProducts(guide, 0).total > 0).map((guide) => ({
      url: `${base}/guides/${guide.slug}`,
      lastModified: latest([new Date(`${guide.reviewed}T00:00:00Z`)]),
      changeFrequency: "weekly" as const,
      priority: .8,
      images: guideProducts(guide, 6).items.flatMap((product) => indexableImages(product.images).slice(0, 1)),
    })),
    ...holidayEdits.filter((edit) => holidayEditProducts(products, edit).length > 0).map((edit) => ({
      url: `${base}/holiday/${edit.slug}`,
      lastModified: catalogueModified,
      changeFrequency: "weekly" as const,
      priority: .6,
    })),
    ...valentineEdits.filter((edit) => valentineEditProducts(products, edit).length > 0).map((edit) => {
      const editItems = valentineEditProducts(products, edit);
      const editImages = editItems.flatMap((product) => indexableImages(product.images).slice(0, 1)).slice(0, 8);
      return {
        url: `${base}/valentine/${edit.slug}`,
        lastModified: latest(editItems.map(productModified)),
        changeFrequency: "weekly" as const,
        priority: .8,
        ...(editImages.length ? { images: editImages } : {}),
      };
    }),
    ...categoryPages.map((category) => {
      const inCategory = live.filter((product) => product.category === category.name && (!category.subcategory || product.subcategory === category.subcategory));
      const categoryImages = inCategory.flatMap((product) => indexableImages(product.images).slice(0, 1)).slice(0, 8);
      return {
        url: `${base}/collections/${category.slug}`,
        lastModified: latest(inCategory.map(productModified)),
        changeFrequency: "weekly" as const,
        priority: .8,
        ...(categoryImages.length ? { images: categoryImages } : {}),
      };
    }),
    ...products.map((product) => {
      const images = indexableImages(product.images);
      return {
        url: `${base}/products/${product.slug}`,
        lastModified: productModified(product),
        changeFrequency: "weekly" as const,
        priority: .8,
        ...(images.length ? { images } : {}),
      };
    }),
    ...stories.map((story) => ({
      url: `${base}/journal/${story.slug}`,
      lastModified: policiesModified,
      changeFrequency: "monthly" as const,
      priority: .5,
    })),
  ];
  return [...entries, ...countryEntries(entries)];
}
