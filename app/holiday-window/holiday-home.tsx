import Image from "next/image";
import Link from "next/link";
import { Footer, Header, type ProductCardProduct } from "../components";
import { products, type Product } from "../data";
import { discountTiers, FIRST_ORDER_CODE, FIRST_ORDER_DISCOUNT_PERCENT, US_FREE_SHIPPING_THRESHOLD_USD, type MarketCode } from "../commerce";
import { NewsletterForm } from "../newsletter-form";
import { NEW_YEAR_ORDER_CUTOFF_END } from "../holiday/window";
import { holidayEditProducts, holidayEdits } from "../holiday/edits";
import { HolidayHero, type HeroModel } from "./holiday-hero";
import { CompleteTheLook, CopyCode, GiftGuide, HolidayCountdown, Money, PromoRail } from "./holiday-interactive";
import { holidayFontClass } from "./fonts";
import { DepthScene, type DepthColorway } from "../depth-scene";
import { HomeSeoGeoBlock } from "../home-seo-geo";
import "./holiday-home.css";

const inStock = (p?: Product): p is Product => Boolean(p && typeof p.stock === "number" && p.stock > 0 && p.images?.length);
const bySlug = (slug: string) => {
  const product = products.find((item) => item.slug === slug);
  return inStock(product) ? product : undefined;
};

const S = {
  emerald: "evelisse-cowl-neck-velvet-mini-dress-emerald-style-07",
  burgundy: "evelisse-cowl-neck-velvet-mini-dress-burgundy-style-23",
  bronze: "auralie-open-back-sequin-mini-dress-smoked-bronze",
  celianne: "celianne-lace-trim-sequin-slip-mini-dress-garnet-rose",
  ameixa: "ameixa-velvet-cowl-dress",
  fio: "fio-dourado-swing-midi-dress",
  bellora: "bellora-slit-slip-maxi-dress-red",
  amalfi: "amalfi-dumpling-bag-large-burgundy",
  satin: "emerald-satin-maxi-dress",
};

// Tamanho dos recortes em public/editorial/depth (mesmo quadro nas 3 cores).
const VELVET_CUT = { width: 492, height: 1599 };

function card(product: Product): ProductCardProduct {
  const { slug, name, price, sizePrices, compareAt, badge, sheet, quadrant, colors, rating, images, gallerySprite, galleryAtlasIndex, galleryAtlasCount, heelAtlasIndex } = product;
  return { slug, name, price, sizePrices, compareAt, badge, sheet, quadrant, colors, rating, images, gallerySprite, galleryAtlasIndex, galleryAtlasCount, heelAtlasIndex };
}

function Bulbs({ flip = false }: { flip?: boolean }) {
  const ys = [11, 19, 22, 18, 9, 10, 19, 22, 17, 9];
  return <div className={`hw-bulbs${flip ? " bottom" : ""}`} aria-hidden="true"><svg viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M0 4 Q75 34 150 4 T300 4"/>{[20, 48, 78, 108, 134, 168, 196, 226, 254, 282].map((x, i) => <circle key={x} cx={x} cy={ys[i]} r="3"/>)}</svg></div>;
}

/** Home de fim de ano (até 01/01/2027). A home atual continua intacta em app/page.tsx e volta em 02/01. */
export function HolidayHome({ market = "US" }: { market?: MarketCode } = {}) {
  const p = Object.fromEntries(Object.entries(S).map(([key, slug]) => [key, bySlug(slug)])) as Record<keyof typeof S, Product | undefined>;
  const top = discountTiers.at(-1)!;

  const heroModels: HeroModel[] = [
    { video: "/holiday/emerald.mp4", poster: "/holiday/poster-emerald.webp", label: "Emerald velvet", alt: "Model in emerald velvet tucking her hair behind her ear", href: `/products/${S.emerald}` },
    { video: "/holiday/auralie.mp4", poster: "/holiday/poster-auralie.webp", label: "Sequins for midnight", alt: "Model in a bronze sequin dress running a hand through her hair", href: `/products/${S.bronze}`, center: true },
    { video: "/holiday/burgundy.mp4", poster: "/holiday/poster-burgundy.webp", label: "Burgundy velvet", alt: "Model in burgundy velvet smoothing her dress", href: `/products/${S.burgundy}` },
  ];

  const categories = [
    { label: "Velvet", href: "/holiday/velvet", image: p.emerald?.images?.[0] },
    { label: "Sequins", href: "/holiday/sequins", image: p.bronze?.images?.[0] },
    { label: "Satin", href: "/holiday/satin", image: p.satin?.images?.[0] || p.bellora?.images?.[0] },
    { label: "Party Dresses", href: "/holiday/party-dresses", image: p.fio?.images?.[0] },
    { label: "Bags", href: "/collections/bags", image: p.amalfi?.images?.[0], contain: true },
    { label: "Gift Cards", href: "/gift-cards", giftCard: true },
  ];

  const nights = [
    { day: "12", title: "A thread of gold", eyebrow: "The office party", product: p.fio, image: "/holiday/win-gold.webp" },
    { day: "24", title: "Emerald by candlelight", eyebrow: "Christmas Eve dinner", product: p.emerald },
    { day: "25", title: "Plum, long sleeves", eyebrow: "Christmas Day", product: p.ameixa },
    { day: "31", title: "Sequins at midnight", eyebrow: "New Year's Eve", product: p.celianne },
  ].filter((night) => night.product);

  // Guia de presentes: peças fixas da vitrine + o que sobrar das coleções de presente, sempre em estoque.
  const giftSlugs = [S.emerald, S.burgundy, S.bronze, S.celianne, S.ameixa, S.fio, S.bellora, S.amalfi];
  const giftPool = new Map<string, Product>();
  for (const slug of giftSlugs) { const product = bySlug(slug); if (product) giftPool.set(slug, product); }
  for (const editSlug of ["gifts-under-50", "gifts-for-her", "gifts-100-and-up"]) {
    const edit = holidayEdits.find((item) => item.slug === editSlug)!;
    for (const product of holidayEditProducts(products, edit).slice(0, 10)) if (!giftPool.has(product.slug)) giftPool.set(product.slug, product);
  }
  const giftProducts = [...giftPool.values()].map(card);

  const lookItems = [
    p.emerald && { product: p.emerald, defaultSize: p.emerald.sizes?.includes("M") ? "M" : p.emerald.sizes?.[0] || "One Size", on: true },
    p.amalfi && { product: p.amalfi, defaultSize: p.amalfi.sizes?.[0] || "One Size", on: true },
    p.bellora && { product: p.bellora, defaultSize: p.bellora.sizes?.includes("M") ? "M" : p.bellora.sizes?.[0] || "One Size", on: false },
  ].filter(Boolean).map((item) => {
    // Cópia simples: só os campos públicos (enumeráveis) vão ao navegador — custos e fornecedor ficam no servidor.
    const entry = item as { product: Product; defaultSize: string; on: boolean };
    return { ...entry, product: { ...entry.product } };
  });

  // Cena em camadas: a mesma modelo nas 3 cores reais (fotos da loja recortadas, alinhadas ao pixel).
  const velvetScene: DepthColorway[] = ([
    [p.burgundy, "burgundy", "Burgundy", "#6e1424", "#8a1c30"],
    [p.emerald, "emerald", "Emerald", "#0f4a33", "#1d6b48"],
    [p.ameixa, "plum", "Plum", "#4f1f3d", "#6d2b52"],
  ] as const).flatMap(([product, key, label, swatch, glow]) => inStock(product) ? [{
    key, label, swatch, glow,
    image: `/editorial/depth/velvet-${key}.webp`, imageWidth: VELVET_CUT.width, imageHeight: VELVET_CUT.height,
    alt: `Model wearing the ${product.name}`, href: `/products/${product.slug}`, name: product.name, price: product.price,
  }] : []);

  return <main className={`hw-page ${holidayFontClass}`}>
    <Header />
    <HolidayHero models={heroModels} />

    <section className="hw-trust" aria-label="Why shop with us">
      <div className="hw-wrap">
        <div><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="12" width="22" height="15"/><path d="M5 17h22M16 12v15M16 12c-2-5-8-6-8-2s8 2 8 2zm0 0c2-5 8-6 8-2s-8 2-8 2z"/></svg><p><strong>Up to {top.percent}% off</strong><span>Applied automatically at checkout</span></p></div>
        <div><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 10h16v12H3zM19 14h6l4 4v4H19z"/><circle cx="8" cy="24" r="2.5"/><circle cx="24" cy="24" r="2.5"/></svg><p><strong>Free US delivery</strong><span>On orders over ${US_FREE_SHIPPING_THRESHOLD_USD}</span></p></div>
        <div><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 11H23l2 16H7z"/><path d="M12 11V9a4 4 0 0 1 8 0v2M12 19l3 3 5-6"/></svg><p><strong>Easy returns</strong><span>Within 30 days</span></p></div>
        <div><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="9" width="24" height="15" rx="2"/><path d="M4 14h24M9 19h6"/></svg><p><strong>E-gift cards</strong><span>Delivered by email in minutes</span></p></div>
      </div>
    </section>

    <HolidayCountdown endsAt={NEW_YEAR_ORDER_CUTOFF_END} />

    <section className="hw-section">
      <div className="hw-wrap">
        <div className="hw-head hw-center"><div><p className="hw-eyebrow hw-berry">Shop the season</p><h2>Find your holiday look</h2></div></div>
        <div className="hw-cats">
          {categories.map((cat) => <Link className="hw-cat" href={cat.href} key={cat.label}>
            <span className={`hw-ring${cat.contain ? " contain" : ""}${cat.giftCard ? " gift" : ""}`}>
              {cat.image ? <Image src={cat.image} alt="" fill sizes="(max-width: 720px) 30vw, 168px" /> : <span className="hw-ring-card" aria-hidden="true"><b>AMB</b><small>Gift card</small></span>}
            </span>
            <span>{cat.label}</span>
          </Link>)}
        </div>
      </div>
    </section>

    <PromoRail eyebrow="Offers & edits" title="What's on this season">
      <article className="hw-promo">
        <Link className="hw-media" href="/holiday" aria-label={`Spend and save, up to ${top.percent}% off`}>
          <span className="hw-gfx night"><Bulbs /><span className="hw-script">Spend &amp; Save</span><span className="hw-sub">Up to {top.percent}% off</span>
            <span className="hw-tiers" aria-hidden="true">{discountTiers.map((tier) => <span key={tier.threshold}><b>{tier.percent}%</b>${tier.threshold}</span>)}</span>
          </span>
        </Link>
        <div className="hw-body"><h3>The more you gift, the more you save</h3><p>Spend ${discountTiers[0].threshold} and save {discountTiers[0].percent}%, up to {top.percent}% off at ${top.threshold}. No code needed.</p><Link className="hw-u-link" href="/holiday">Shop the edit</Link></div>
      </article>
      <article className="hw-promo">
        <Link className="hw-media" href="/gift-cards" aria-label="AMB e-gift cards">
          <span className="hw-gfx gold"><Bulbs /><span className="hw-giftcard-face"><span>AMB<small>BOUTIQUE</small></span><b>$25–$500</b><small>E-gift card</small></span></span>
        </Link>
        <div className="hw-body"><h3>The gift that&apos;s never late</h3><p>An e-gift card arrives by email in minutes, with your note. No expiry, no fees.</p><Link className="hw-u-link" href="/gift-cards">Send a gift card</Link></div>
      </article>
      <article className="hw-promo">
        <div className="hw-media"><span className="hw-gfx berry"><Bulbs /><span className="hw-script">Welcome</span><span className="hw-sub">{FIRST_ORDER_DISCOUNT_PERCENT}% off your first order</span><Bulbs flip /></span></div>
        <div className="hw-body"><h3>New here? Take {FIRST_ORDER_DISCOUNT_PERCENT}% off</h3><p>Use the code at checkout on your first AMB order.</p><CopyCode code={FIRST_ORDER_CODE} /></div>
      </article>
      {p.emerald && <article className="hw-promo">
        <Link className="hw-media" href="/holiday/velvet"><Image src="/holiday/win-emerald.webp" alt="Model in emerald velvet" fill sizes="(max-width: 520px) 82vw, (max-width: 1080px) 45vw, 30vw" /></Link>
        <div className="hw-body"><h3>Velvet season</h3><p>Emerald, burgundy and plum velvet with soft cowl necklines.</p><Link className="hw-u-link" href="/holiday/velvet">Shop velvet</Link></div>
      </article>}
      {p.bronze && <article className="hw-promo">
        <Link className="hw-media" href="/holiday/sequins"><Image src={p.bronze.images![0]} alt={p.bronze.name} fill sizes="(max-width: 520px) 82vw, (max-width: 1080px) 45vw, 30vw" /></Link>
        <div className="hw-body"><h3>Sequins for midnight</h3><p>Open backs and slip straps that catch the light on New Year&apos;s Eve.</p><Link className="hw-u-link" href="/holiday/sequins">Shop sequins</Link></div>
      </article>}
      {p.amalfi && <article className="hw-promo">
        <Link className="hw-media contain" href="/holiday/gifts-for-her"><Image src={p.amalfi.images![0]} alt={p.amalfi.name} fill sizes="(max-width: 520px) 82vw, (max-width: 1080px) 45vw, 30vw" /></Link>
        <div className="hw-body"><h3>Gifts she&apos;ll keep</h3><p>{p.amalfi.name}, <Money usd={p.amalfi.price} />. Bags, heels and finishing touches.</p><Link className="hw-u-link" href="/holiday/gifts-for-her">Shop gifts</Link></div>
      </article>}
      {p.fio && <article className="hw-promo">
        <Link className="hw-media" href="/holiday/office-party"><Image src="/holiday/win-gold.webp" alt={`Model in the ${p.fio.name}`} fill sizes="(max-width: 520px) 82vw, (max-width: 1080px) 45vw, 30vw" /></Link>
        <div className="hw-body"><h3>Office party, sorted</h3><p>Satin blouses, midi skirts and easy dresses, from the desk to the dance floor.</p><Link className="hw-u-link" href="/holiday/office-party">Shop the edit</Link></div>
      </article>}
    </PromoRail>

    <section className="hw-section hw-tight" id="occasions">
      <div className="hw-wrap">
        <div className="hw-head"><div><p className="hw-eyebrow hw-berry">Dressed for the calendar</p><h2>Four nights, four looks</h2></div></div>
        <div className="hw-nights">
          {nights.map((night) => <Link className="hw-night" href={`/products/${night.product!.slug}`} key={night.day}>
            <span className="hw-night-im"><Image src={night.image || night.product!.images![0]} alt={night.product!.name} fill sizes="(max-width: 1080px) 50vw, 25vw" /><span className="hw-date"><b>{night.day}</b><span>DEC</span></span></span>
            <span className="hw-eyebrow hw-soft">{night.eyebrow}</span>
            <h3>{night.title}</h3>
            <span className="hw-night-price">{night.product!.name} · <Money usd={night.product!.price} /></span>
          </Link>)}
        </div>
      </div>
    </section>

    <GiftGuide products={giftProducts} />

    {lookItems.length >= 2 && <CompleteTheLook image="/holiday/win-emerald.webp" items={lookItems} />}

    {velvetScene.length >= 2 && <DepthScene
      word="Velvet"
      eyebrow="The holiday story"
      title="Velvet,"
      titleAccent="after dark"
      copy="Deep color, soft drape and a cowl neckline that moves with you. Cut to catch candlelight at dinner and stay comfortable until the last toast."
      colorways={velvetScene}
    />}

    <section className="hw-giftband">
      <div className="hw-wrap">
        <div className="hw-giftband-card" aria-hidden="true"><span>AMB<small>BOUTIQUE</small></span><b>$100</b><small>E-gift card</small></div>
        <div>
          <p className="hw-eyebrow hw-gold">Running out of time?</p>
          <h2>Give an e-gift card</h2>
          <p>Choose from $25 to $500, add a personal note and we&apos;ll email it in minutes, even on Christmas Eve. She picks the dress.</p>
          <div className="hw-ctas"><Link className="hw-btn hw-btn-glow" href="/gift-cards">Send a gift card</Link><Link className="hw-btn hw-btn-line" href="/gift-cards#balance">Check a balance</Link></div>
        </div>
      </div>
    </section>

    <section className="hw-section">
      <div className="hw-wrap hw-faq">
        <aside><p className="hw-eyebrow hw-berry">Holiday help</p><h2>Before you order</h2><p>Still deciding? Write to info@ambboutique.online and we&apos;ll help with fit or delivery.</p></aside>
        <div className="hw-acc">
          <details open><summary>When will my order arrive?</summary><p>US orders are delivered in an estimated 12–18 business days after one business day of preparation. US orders placed by December 3 arrive by December 31. The Christmas delivery cut-off has passed, so for Christmas we recommend an e-gift card: it arrives by email in minutes.</p></details>
          <details><summary>Is delivery free?</summary><p>US delivery is free on orders over ${US_FREE_SHIPPING_THRESHOLD_USD}. Below that, standard US delivery is $9.95. We also ship tracked to Canada, the UK, Australia and New Zealand.</p></details>
          <details><summary>How does Spend &amp; Save work?</summary><p>{discountTiers.map((tier) => `$${tier.threshold} saves ${tier.percent}%`).join(", ")} on eligible pieces. The discount is applied at checkout. Offers don&apos;t combine: if you also use {FIRST_ORDER_CODE}, you get whichever saves you more.</p></details>
          <details><summary>How do e-gift cards work?</summary><p>Choose an amount from $25 to $500 and we email the code right away, to them or to you. It never expires, has no fees and works alongside our offers: enter it in the Gift card field of your bag before checkout. Any remaining balance stays on the card.</p></details>
          <details><summary>What if it doesn&apos;t fit?</summary><p>Returns are accepted within 30 days. Our size guide includes US, CA, UK, AU and NZ conversions, and Fit Studio suggests your size in about 20 seconds.</p></details>
          <details><summary>Which payment methods do you accept?</summary><p>Visa, Mastercard, American Express and Apple Pay, through a secure Stripe checkout, plus AMB e-gift cards.</p></details>
        </div>
      </div>
    </section>

    <section className="hw-news">
      <div className="hw-wrap">
        <p className="hw-eyebrow hw-berry">Join the AMB list</p>
        <h2>First look at the New Year arrivals</h2>
        <p>New pieces, private offers and style notes. New subscribers get {FIRST_ORDER_DISCOUNT_PERCENT}% off their first order.</p>
        <div className="hw-news-form"><NewsletterForm /></div>
      </div>
    </section>
    <HomeSeoGeoBlock mode="current" market={market} />
    <Footer />
  </main>;
}
