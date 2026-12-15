import { homeMetadata } from "./country-metadata";
import Link from "next/link";
import Image from "next/image";
import { Footer, Header, ProductCard, type ProductCardProduct } from "./components";
import { products, type Product } from "./data";
import { NewsletterForm } from "./newsletter-form";
import { HeroCarousel } from "./hero-carousel";
import { NewInCarousel } from "./new-in-carousel";
import { PersonalizedProducts } from "./personalized-products";
import { EditorialStackMotion } from "./editorial-stack-motion";
import { EditorialHorizontal, type EditorialLook } from "./editorial-horizontal";
import { DressingRoom, type DressingRoomLook } from "./dressing-room";
import { arrivalRank, storefrontNewArrivals, storefrontReadyProducts } from "./storefront-products";
import editorialFourLooks from "../imports/editorial-four-looks.json";
import newInCarouselManifest from "../imports/new-in-carousel.json";
import editorialModelOverrides from "../imports/editorial-model-overrides.json";
import { HolidayHome } from "./holiday-window/holiday-home";
import { holidayWindowActive } from "./holiday/window";
import { ValentineHome } from "./valentine-window/valentine-home";
import { valentineWindowActive } from "./valentine/window";
import { HomeSeoGeoBlock } from "./home-seo-geo";

// 01/12/2026: layout de fim de ano até 01/01/2027. A home atual (abaixo) fica em stand-by, intacta, e volta
// sozinha em 02/01/2027 — a página se regenera a cada 10 minutos, sem novo deploy.
export const revalidate = 600;

// hreflang recíproco com as lojas /ca, /uk, /au, /nz.
export const metadata = homeMetadata("US");

const NEW_IN_CAROUSEL_LIMIT = 16;
const APPAREL_CATEGORIES = new Set([
  "Dresses",
  "Sets",
  "Playsuits",
  "Tops",
  "Skirts",
  "Pants",
  "Shorts",
  "Knitwear",
]);
const MANNEQUIN_SLUGS = new Set(editorialModelOverrides.mannequin || []);

function toCarouselCardProduct(product: Product): ProductCardProduct {
  return {
    slug: product.slug,
    name: product.name,
    price: product.price,
    sizePrices: product.sizePrices,
    compareAt: product.compareAt,
    badge: product.badge,
    sheet: product.sheet,
    quadrant: product.quadrant,
    colors: product.colors,
    rating: product.rating,
    images: product.images,
    gallerySprite: product.gallerySprite,
    galleryAtlasIndex: product.galleryAtlasIndex,
    galleryAtlasCount: product.galleryAtlasCount,
    heelAtlasIndex: product.heelAtlasIndex,
  };
}

function styleFamily(name: string): string {
  return name.split("—")[0].trim().toLowerCase();
}

function selectNewInCarouselProducts(): ProductCardProduct[] {
  const readyBySlug = new Map(storefrontReadyProducts.map((product) => [product.slug, product]));
  const highestManifestRank = newInCarouselManifest.looks[0]?.arrivalRank ?? 0;
  const selected: ProductCardProduct[] = [];
  const usedSlugs = new Set<string>();
  const usedFamilies = new Set<string>();

  const tryPush = (product: Product | undefined) => {
    if (!product || selected.length >= NEW_IN_CAROUSEL_LIMIT) return;
    if (usedSlugs.has(product.slug) || MANNEQUIN_SLUGS.has(product.slug)) return;
    if (!APPAREL_CATEGORIES.has(product.category)) return;
    const family = styleFamily(product.name);
    if (usedFamilies.has(family)) return;
    usedSlugs.add(product.slug);
    usedFamilies.add(family);
    selected.push(toCarouselCardProduct(product));
  };

  // Automatically surface brand-new arrivals added even before prebuild re-runs.
  for (const arrival of storefrontNewArrivals) {
    if (arrivalRank(arrival.slug) <= highestManifestRank) break;
    tryPush(arrival);
  }

  // Verified human-model arrivals generated automatically during prebuild.
  for (const entry of newInCarouselManifest.looks) {
    tryPush(readyBySlug.get(entry.slug));
  }

  // Fallback fill if any manifest item went out of stock.
  if (selected.length < NEW_IN_CAROUSEL_LIMIT) {
    for (const arrival of storefrontNewArrivals) {
      if (selected.length >= NEW_IN_CAROUSEL_LIMIT) break;
      tryPush(arrival);
    }
  }

  return selected;
}

const collections = [
  { title: "Dresses", subtitle: "Made for every plan", image: "category-one q1", href: "/collections/dresses" },
  { title: "Tops & Blouses", subtitle: "Elevated everyday layers", image: "category-one q2", href: "/collections/tops-blouses" },
  { title: "Rompers & Playsuits", subtitle: "One-and-done ease", image: "category-one q3", href: "/collections/rompers-playsuits" },
];

export default function Home() {
  if (holidayWindowActive()) return <HolidayHome />;
  if (valentineWindowActive()) return <ValentineHome />;
  const newInCarouselProducts = selectNewInCarouselProducts();
  const finishingTouches = products.filter((product) => product.category === "Bags" || product.category === "Shoes").slice(0, 4);
  const bySlug = (slug: string) => storefrontReadyProducts.find((product) => product.slug === slug);
  // "Your AMB Edit" shows the top 4 for the shopper's favourite categories. The
  // top 4 of each category is enough to rank them exactly, without sending the
  // whole catalogue in the HTML.
  // Same score as rankRecommendations without preferences: rating bonus minus position.
  const baseScore = (product: Product) => (product.rating ? 4 : 0) - (product.catalogOrder ?? 0) / 100;
  const personalizedCandidates = Object.values(storefrontReadyProducts
    .map((product, index) => ({ ...product, catalogOrder: index }))
    .reduce<Record<string, Product[]>>((groups, product) => {
      (groups[product.category] ||= []).push(product);
      return groups;
    }, {}))
    .flatMap((group) => group.sort((a, b) => baseScore(b) - baseScore(a)).slice(0, 4))
    .sort((a, b) => (a.catalogOrder ?? 0) - (b.catalogOrder ?? 0));
  const editorialLooks: EditorialLook[] = editorialFourLooks.looks.flatMap((entry) => {
    const product = bySlug(entry.slug) || products.find((item) => item.slug === entry.slug);
    const image = product?.images?.[0] || entry.image;
    return product && image
      ? [{ slug: product.slug, name: product.name, image, eyebrow: entry.eyebrow, copy: entry.copy } satisfies EditorialLook]
      : [];
  });
  const featureProduct = bySlug("calla-maxi-dress");
  const dressingRoomSpec = [
    ["prado-vneck-print-midi-dress", "01", "Morning Light", "9:30 AM · MORNING", "Airy white meadow botanical midi with a flattering V-neckline and breezy three-quarter sleeves.", "/editorial/dressing-room/look-01.webp"],
    ["evelisse-cowl-neck-velvet-mini-dress-emerald-style-07", "02", "Holiday Afternoon", "3:00 PM · LA JOLLA", "Plush emerald velvet with a softly draped cowl neckline and effortless movement above the knee.", "/editorial/dressing-room/look-02.webp"],
    ["evelisse-cowl-neck-velvet-mini-dress-burgundy-style-23", "03", "Golden Hour", "6:30 PM · COCKTAIL", "Deep burgundy velvet cut to catch warm evening light with understated seasonal polish.", "/editorial/dressing-room/look-03.webp"],
    ["fio-dourado-swing-midi-dress", "04", "After Dark", "8:30 PM · EVENING", "Architectural black-and-gold sleeveless midi with a fluid flared skirt made for dinner plans.", "/editorial/dressing-room/look-04.webp"],
  ] as const;
  const dressingRoomLooks: DressingRoomLook[] = dressingRoomSpec.flatMap(([slug, chapter, moment, timeLabel, note, bedroomImage]) => {
    const product = bySlug(slug) || products.find((item) => item.slug === slug);
    return product ? [{ chapter, moment, timeLabel, note, bedroomImage, product }] : [];
  });

  return (
    <main>
      <Header />
      <HeroCarousel />

      <NewInCarousel products={newInCarouselProducts} />

      <section className="statement-strip" data-reveal><p className="rotating-copy" aria-label="New season, new perspective, confidence and expression"><span>New season, new</span><span className="rotating-window" aria-hidden="true"><span className="rotating-track"><span>perspective.</span><span>confidence.</span><span>expression.</span><span>perspective.</span></span></span></p><span>Thoughtfully curated · Designed for wherever life takes you.</span><Link href="/collections">Discover the Edit</Link></section>

      {dressingRoomLooks.length > 0 && <DressingRoom looks={dressingRoomLooks} />}

      <section className="section shell" data-reveal>
        <div className="section-heading"><div><p>CURATED FOR YOU</p><h2>Your AMB Edit</h2></div><Link href="/collections">View all</Link></div>
        <PersonalizedProducts catalog={personalizedCandidates}/>
      </section>

      <section className="collection-tiles shell" data-reveal>
        {collections.map((item) => <Link href={item.href} key={item.title} className={`collection-tile ${item.image}`}><div><p>{item.subtitle}</p><h2>{item.title}</h2><span>Shop Now</span></div></Link>)}
      </section>

      <section className="editorial-banner" data-reveal>
        <div><p>THE COASTAL WARDROBE</p><h2>Made for Golden Hour</h2><span>Soft tailoring, fluid dresses and understated accessories inspired by golden-hour days.</span><Link className="button dark" href="/collections">Shop the Story</Link></div>
      </section>

      <EditorialHorizontal looks={editorialLooks} />

      {finishingTouches.length > 0 && <section className="section shell" data-reveal>
        <div className="section-heading"><div><p>THE FINISHING TOUCH</p><h2>Bags & Heels</h2></div><div><Link href="/collections/bags">Shop Bags</Link>&nbsp;&nbsp;·&nbsp;&nbsp;<Link href="/collections/heels">Shop Heels</Link></div></div>
        <div className="product-row">{finishingTouches.map((p) => <ProductCard key={p.slug} product={p} compact />)}</div>
      </section>}

      <section className="values-band" data-reveal><div><strong>California Ease</strong><span>Thoughtfully curated, easy to wear</span></div><div><strong>Easy Returns</strong><span>Simple returns within 30 days</span></div><div><strong>Worldwide Delivery</strong><span>US, Canada, UK, Australia & New Zealand</span></div><div><strong>Personal Service</strong><span>We’re here at info@ambboutique.online</span></div></section>

      <section className="explore section shell" data-reveal>
        <div className="section-heading centered"><div><p>FIND YOUR FAVORITES</p><h2>Explore the Collections</h2></div></div>
        <div className="explore-grid">
          <Link href="/collections/dresses" className="explore-card category-one q1"><div><h3>Dresses</h3><span>Shop the edit</span></div></Link>
          <Link href="/collections/bags" className="explore-card category-two q3"><div><h3>Bags</h3><span>Shop the edit</span></div></Link>
          <Link href="/collections/heels" className="explore-card category-two q4"><div><h3>Heels</h3><span>Shop the edit</span></div></Link>
        </div>
      </section>

      <div className="editorial-stack">
        <EditorialStackMotion />
        {featureProduct?.images?.[0] && <section className="feature-split stack-panel">
          <div className="feature-copy"><p>THE AMB FAVORITE</p><h2>{featureProduct.name}</h2><span>A graceful black silhouette with considered movement, selected for polished evenings and effortless entrances.</span><strong>${featureProduct.price}</strong><Link className="button dark" href={`/products/${featureProduct.slug}`}>View the Dress</Link></div>
          <div className="feature-image"><Image src={featureProduct.images[0]} alt={`${featureProduct.name} by AMB BOUTIQUE`} fill sizes="(max-width: 900px) 100vw, 50vw" /></div>
        </section>}

        <div className="stack-panel founder-panel">
          <section className="founder section shell">
            <div className="founder-image story-editorial" role="img" aria-label="AMB Boutique new arrivals editorial" />
            <div className="founder-copy"><p>OUR STORY</p><h2>A boutique with a<br/>California state of mind.</h2><blockquote>“I created AMB BOUTIQUE for women who want getting dressed to feel easy, polished and personal.”</blockquote><span>— Ana Paula Maciel, Founder</span><p>Every piece is selected for its versatility, confidence and effortless femininity.</p><Link href="/about">Meet AMB Boutique</Link></div>
          </section>
        </div>

        <div className="stack-panel journal-panel">
          <section className="journal section shell">
            <div className="section-heading centered"><div><p>THE AMB JOURNAL</p><h2>Style Notes</h2></div></div>
            <div className="journal-grid">
              <article><div className="journal-photo journal-brunch"/><p>THE EDIT</p><h3>What to wear from brunch to golden hour</h3><Link href="/journal/brunch-to-golden-hour">Read the story</Link></article>
              <article><div className="journal-photo journal-handbags"/><p>ACCESSORIES</p><h3>The everyday bag, perfected</h3><Link href="/journal/the-everyday-bag">Read the story</Link></article>
              <article><div className="journal-photo journal-capsule"/><p>STYLE GUIDE</p><h3>Five pieces, endless possibilities</h3><Link href="/journal/five-pieces-endless-possibilities">Read the story</Link></article>
            </div>
          </section>
        </div>
      </div>

      <section className="newsletter" data-reveal><div className="newsletter-photo" role="img" aria-label="AMB Boutique fashion editorial"/><div><p>JOIN THE AMB LIST</p><h2>A little something<br/>beautiful, in your inbox.</h2><span>Be first to discover new arrivals, private offers and style notes.</span><NewsletterForm/><small>By subscribing, you agree to receive AMB BOUTIQUE news and offers. Unsubscribe anytime.</small></div></section>
      <HomeSeoGeoBlock mode="current" />
      <Footer />
    </main>
  );
}
