/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import Link from "next/link";
import { Footer, Header } from "../components";
import { products, type Product } from "../data";
import {
  discountTiers,
  FIRST_ORDER_CODE,
  FIRST_ORDER_DISCOUNT_PERCENT,
  US_FREE_SHIPPING_THRESHOLD_USD,
  type MarketCode,
} from "../commerce";
import { NewsletterForm } from "../newsletter-form";
import { holidayFontClass } from "../holiday-window/fonts";
import { VALENTINE_US_ORDER_CUTOFF_END } from "../valentine/window";
import { valentineEditProducts, valentineEdits, valentineEligible } from "../valentine/edits";
import {
  ValentineInteractiveExperience,
  type PopOutMoment,
  type StylingAccessory,
  type ValentineMood,
} from "./valentine-stage";
import {
  ValentineCopyCode,
  ValentineCountdown,
  ValentineGiftGuide,
  ValentineMoney,
  ValentinePromoRail,
  type ValentineGiftCardItem,
} from "./valentine-commerce-sections";
import { buildValentineEditorialData } from "./valentine-curations";
import { ValentineAtelierShowcase } from "./valentine-atelier-showcase";
import {
  ValentineEditorialIndex,
  ValentineKineticWall,
  ValentineUpCloseStrip,
  ValentineVelvetCurtainFinale,
} from "./valentine-discovery-sections";
import { HomeSeoGeoBlock } from "../home-seo-geo";
import "./valentine-home.css";
import "./valentine-higz.css";

const SLUGS = {
  crimsonDress: "double-breasted-blazer-midi-dress-red",
  blushDress: "v-neck-gathered-sleeve-sweater-midi-dress-pink",
  burgundyDress: "veradis-belted-ribbed-turtleneck-dress-wine",
  laceNoirDress: "off-shoulder-lace-hem-sweater-dress-black",
  bordeauxCoat: "belted-faux-leather-shirt-coat-burgundy",
  redBag: "lanyi-structured-three-compartment-satchel-big-red",
  pinkBag: "twinbird-quilted-chain-bag-pink",
  burgundyBag: "winged-top-handle-tote-burgundy",
  scarletHeel: "ravissa-pointed-buckle-pump-scarlet",
  goldNecklace: "talienne-paperclip-layered-necklace-gold",
  coraRedBag: "cora-saddle-bag-red",
} as const;

function findReady(slug: string): Product | undefined {
  const found = products.find((item) => item.slug === slug);
  return found && valentineEligible(found) ? found : undefined;
}

/** Cópia pública do produto para componentes client (omite campos não-enumeráveis de custo/fornecedor). */
function publicProduct(product: Product): Product {
  return { ...product };
}

function toCard(product: Product): ValentineGiftCardItem {
  const {
    slug,
    name,
    category,
    price,
    sizePrices,
    compareAt,
    badge,
    stock,
    sheet,
    quadrant,
    colors,
    rating,
    shipsToUsOnly,
    images,
    gallerySprite,
    galleryAtlasIndex,
    galleryAtlasCount,
    heelAtlasIndex,
  } = product;
  return {
    slug,
    name,
    category,
    price,
    sizePrices,
    compareAt,
    badge,
    stock,
    sheet,
    quadrant,
    colors,
    rating,
    shipsToUsOnly,
    images,
    gallerySprite,
    galleryAtlasIndex,
    galleryAtlasCount,
    heelAtlasIndex,
  };
}

/**
 * Home híbrida de Valentine's Day (EUA · 02 de janeiro a 14 de fevereiro):
 * Une a estrutura comercial completa de temporada da AMB Boutique com os efeitos interativos premium
 * (palavra gigante + troca de 3 moods com looks novos de outono/inverno de New In que mudam a cor da página,
 * vestido recortado viajando com a rolagem, paralaxe em camadas com sombra projetada a 1/4, cartões com recorte
 * saltando por cima, mesa de styling ligada à sacola real e palavra VALENTINE com cetim/pétalas revelada no fecho).
 */
export function ValentineHome({ market = "US" }: { market?: MarketCode } = {}) {
  const p = Object.fromEntries(
    Object.entries(SLUGS).map(([k, slug]) => [k, findReady(slug)]),
  ) as Record<keyof typeof SLUGS, Product | undefined>;

  const top = discountTiers.at(-1)!;

  const rawMoods: Array<ValentineMood | undefined> = [
    p.crimsonDress && {
      id: "1" as const,
      shortLabel: "Crimson Tailoring",
      eyebrow: "New In · Valentine's Day Mood 01",
      headline: "Tailored for",
      headlineAccent: "candlelight",
      description:
        "Sculpted crimson double-breasted tailoring with gold-tone waist buttons and long sleeves built for February 14 dinner reservations.",
      worldColor: "#5E0B18",
      worldGlow: "#A91D32",
      darkSurface: "#260810",
      cutoutSrc: "/valentine/look-crimson.webp",
      walkFrames: [
        "/valentine/look-crimson.webp",
        "/valentine/look-crimson-step1.webp",
        "/valentine/look-crimson-step2.webp",
        "/valentine/look-crimson-arrive.webp",
      ],
      editHref: "/valentine/crimson-edit",
      product: publicProduct(p.crimsonDress),
      craftTitle: "Sharp scarlet,",
      craftScript: "winter-tailored",
      craftPoints: [
        {
          title: "Notched blazer lapels & long sleeves",
          detail: "Warm, structured coverage made for U.S. winter evenings without needing an extra layer indoors.",
        },
        {
          title: "Double-breasted gold-tone waist buttons",
          detail: "Defines the waist cleanly and catches warm candlelight across the table.",
        },
        {
          title: "Spend & Save eligible up to 25% off",
          detail: "Pair with a crimson leather bucket bag or scarlet pointed pumps to unlock automatic checkout savings.",
        },
      ],
      props: [
        { src: "/valentine/prop-petal-crimson.webp", slot: "f1", depth: 36, blur: 2, rotate: -14 },
        { src: "/valentine/prop-bow-crimson.webp", slot: "f2", depth: 18, rotate: 10 },
        { src: "/valentine/prop-wax-seal.webp", slot: "f3", depth: 12, rotate: -8 },
        { src: "/valentine/prop-petal-crimson.webp", slot: "f4", depth: 42, blur: 3, rotate: 38 },
        { src: "/valentine/prop-petal-blush.webp", slot: "f5", depth: 15, rotate: -24 },
        { src: "/valentine/prop-petal-crimson.webp", slot: "f6", depth: 26, blur: 1, rotate: 64 },
      ],
      defaultAccessorySlug: SLUGS.redBag,
    },
    p.blushDress && {
      id: "2" as const,
      shortLabel: "Blush Knit",
      eyebrow: "New In · Valentine's Day Mood 02",
      headline: "Soft blush,",
      headlineAccent: "winter warmth",
      description:
        "A plush pink V-neck sweater midi dress with gathered bishop sleeves and a clean midi column — effortless romance for cold February nights.",
      worldColor: "#6B2836",
      worldGlow: "#BA6174",
      darkSurface: "#311018",
      cutoutSrc: "/valentine/look-blush.webp",
      walkFrames: [
        "/valentine/look-blush.webp",
        "/valentine/look-blush-step1.webp",
        "/valentine/look-blush-step2.webp",
        "/valentine/look-blush-arrive.webp",
      ],
      editHref: "/valentine/blush-rose",
      product: publicProduct(p.blushDress),
      craftTitle: "Plush blush,",
      craftScript: "softly gathered",
      craftPoints: [
        {
          title: "V-neckline & gathered bishop sleeves",
          detail: "Soft volume through the sleeve balanced by ribbed cuffs and an open collarbone for gold chains.",
        },
        {
          title: "Figure-skimming winter knit midi",
          detail: "Pairs naturally with tall cream boots or pointed heels from afternoon gallery dates to dinner.",
        },
        {
          title: "New In · Styled with quilted blush leather",
          detail: "Match with the Twinbird quilted chain bag to hit the $200 Spend & Save tier immediately.",
        },
      ],
      props: [
        { src: "/valentine/prop-petal-blush.webp", slot: "f1", depth: 36, blur: 2, rotate: 16 },
        { src: "/valentine/prop-bow-blush.webp", slot: "f2", depth: 20, rotate: -9 },
        { src: "/valentine/prop-petal-crimson.webp", slot: "f3", depth: 11, rotate: 22 },
        { src: "/valentine/prop-petal-blush.webp", slot: "f4", depth: 40, blur: 3, rotate: -42 },
        { src: "/valentine/prop-wax-seal.webp", slot: "f5", depth: 14, rotate: 12 },
        { src: "/valentine/prop-petal-blush.webp", slot: "f6", depth: 25, blur: 1, rotate: 52 },
      ],
      defaultAccessorySlug: SLUGS.pinkBag,
    },
    p.burgundyDress && {
      id: "3" as const,
      shortLabel: "Midnight Wine",
      eyebrow: "New In · Valentine's Day Mood 03",
      headline: "Wine rib-knit,",
      headlineAccent: "after dark",
      description:
        "Deep wine-burgundy ribbed turtleneck midi with long sleeves and a structured waist belt made for late February reservations.",
      worldColor: "#320A14",
      worldGlow: "#7B172E",
      darkSurface: "#1D060C",
      cutoutSrc: "/valentine/look-burgundy.webp",
      walkFrames: [
        "/valentine/look-burgundy.webp",
        "/valentine/look-burgundy-step1.webp",
        "/valentine/look-burgundy-step2.webp",
        "/valentine/look-burgundy-arrive.webp",
      ],
      editHref: "/valentine/midnight-velvet",
      product: publicProduct(p.burgundyDress),
      craftTitle: "Deep wine,",
      craftScript: "belted rib-knit",
      craftPoints: [
        {
          title: "Folded turtleneck & full-length sleeves",
          detail: "Cozy cold-weather knitwear refined into a sleek evening column silhouette.",
        },
        {
          title: "Structured buckle waist belt included",
          detail: "Shapes an hourglass line effortlessly over vertical rib-knit texture.",
        },
        {
          title: "Rich bordeaux palette for evening light",
          detail: "Style with the Burgundy Winged Tote and gold layered links for up to 25% Spend & Save.",
        },
      ],
      props: [
        { src: "/valentine/prop-wax-seal.webp", slot: "f1", depth: 30, rotate: -10 },
        { src: "/valentine/prop-bow-crimson.webp", slot: "f2", depth: 18, rotate: 12 },
        { src: "/valentine/prop-petal-crimson.webp", slot: "f3", depth: 12, rotate: -28 },
        { src: "/valentine/prop-petal-crimson.webp", slot: "f4", depth: 40, blur: 2.5, rotate: 34 },
        { src: "/valentine/prop-bow-blush.webp", slot: "f5", depth: 15, rotate: -14 },
        { src: "/valentine/prop-petal-blush.webp", slot: "f6", depth: 24, blur: 1, rotate: -48 },
      ],
      defaultAccessorySlug: SLUGS.burgundyBag,
    },
  ];
  const moods = rawMoods.filter((item): item is ValentineMood => Boolean(item));

  const rawMoments: Array<PopOutMoment | undefined> = [
    p.laceNoirDress && {
      badgeTop: "13",
      badgeBottom: "FEB",
      eyebrow: "Galentine's Night Out · New In",
      title: "Off-shoulder knit & lace",
      note: "Relaxed black long-sleeve sweater mini edged with asymmetric floral Chantilly lace.",
      cardColor: "#631323",
      cutoutSrc: "/valentine/look-lace-noir.webp",
      accentPropSrc: "/valentine/prop-bow-blush.webp",
      product: publicProduct(p.laceNoirDress),
    },
    p.bordeauxCoat && {
      badgeTop: "14",
      badgeBottom: "FEB",
      eyebrow: "Dinner Arrival · New In",
      title: "Belted bordeaux coat",
      note: "Supple burgundy faux-leather shirt coat with tie belt for arriving warm and polished.",
      cardColor: "#78263A",
      cutoutSrc: "/valentine/look-bordeaux-coat.webp",
      accentPropSrc: "/valentine/prop-petal-blush.webp",
      product: publicProduct(p.bordeauxCoat),
    },
    p.pinkBag && {
      badgeTop: "GIFT",
      badgeBottom: "BAG",
      eyebrow: "Gifts She'll Keep · New In",
      title: "Blush quilted chain bag",
      note: "Chevron-quilted blush pink with antique-gold twinbird ring buckle — zero sizing guesswork.",
      cardColor: "#4A0C18",
      cutoutSrc: "/valentine/acc-bag-pink.webp",
      accentPropSrc: "/valentine/prop-wax-seal.webp",
      isAccessory: true,
      product: publicProduct(p.pinkBag),
    },
    p.scarletHeel && {
      badgeTop: "HEEL",
      badgeBottom: "EDIT",
      eyebrow: "The Finishing Touch",
      title: "Pointed scarlet pump",
      note: "Sculpted tonal buckle and sharp pointed toe to anchor any winter dress.",
      cardColor: "#2C0911",
      cutoutSrc: "/valentine/acc-heel-scarlet.webp",
      accentPropSrc: "/valentine/prop-petal-crimson.webp",
      isAccessory: true,
      product: publicProduct(p.scarletHeel),
    },
  ];
  const moments = rawMoments.filter((item): item is PopOutMoment => Boolean(item));

  const rawAccessories: Array<StylingAccessory | undefined> = [
    p.redBag && {
      product: publicProduct(p.redBag),
      cutoutSrc: "/valentine/acc-bag-red.webp",
      slotClass: "slot-bag" as const,
      shortTitle: "Lanyi Crimson Leather Satchel",
    },
    p.pinkBag && {
      product: publicProduct(p.pinkBag),
      cutoutSrc: "/valentine/acc-bag-pink.webp",
      slotClass: "slot-clutch" as const,
      shortTitle: "Twinbird Blush Chain Bag",
    },
    p.burgundyBag && {
      product: publicProduct(p.burgundyBag),
      cutoutSrc: "/valentine/acc-bag-burgundy.webp",
      slotClass: "slot-bag" as const,
      shortTitle: "Winged Burgundy Tote",
    },
    p.scarletHeel && {
      product: publicProduct(p.scarletHeel),
      cutoutSrc: "/valentine/acc-heel-scarlet.webp",
      slotClass: "slot-heel" as const,
      shortTitle: "Ravissa Scarlet Buckle Pump",
    },
    p.goldNecklace && {
      product: publicProduct(p.goldNecklace),
      cutoutSrc: "/valentine/acc-necklace-gold.webp",
      slotClass: "slot-necklace" as const,
      shortTitle: "Talienne Gold Layered Necklace",
    },
  ];
  const stylingAccessories = rawAccessories.filter((item): item is StylingAccessory => Boolean(item));

  const categories = [
    { label: "Crimson Edit", href: "/valentine/crimson-edit", image: p.crimsonDress?.images?.[0] },
    { label: "Blush Knits", href: "/valentine/blush-rose", image: p.blushDress?.images?.[0] },
    { label: "Wine & Bordeaux", href: "/valentine/midnight-velvet", image: p.burgundyDress?.images?.[0] },
    { label: "Galentine's", href: "/valentine/galentines", image: p.laceNoirDress?.images?.[0] },
    { label: "Bags & Heels", href: "/valentine/bow-heels-and-bags", image: p.pinkBag?.images?.[0], contain: true },
    { label: "E-Gift Cards", href: "/gift-cards", giftCard: true },
  ];

  // Curated interactive sections powered by verified in-stock AMB Boutique catalog
  const editorial = buildValentineEditorialData(market);

  // Expanded pool of real Valentine gift items across all price & category brackets
  const giftPool = new Map<string, Product>();
  for (const prod of editorial.giftGuideItems) {
    giftPool.set(prod.slug, prod);
  }
  for (const key of Object.keys(SLUGS) as Array<keyof typeof SLUGS>) {
    const prod = p[key];
    if (prod && !giftPool.has(prod.slug)) giftPool.set(prod.slug, prod);
  }
  for (const editSlug of ["gifts-under-50", "gifts-under-100", "date-night-dresses", "gifts-for-her"]) {
    const edit = valentineEdits.find((item) => item.slug === editSlug);
    if (!edit) continue;
    for (const prod of valentineEditProducts(products, edit).slice(0, 8)) {
      if (!giftPool.has(prod.slug)) giftPool.set(prod.slug, prod);
    }
  }
  const giftProducts = [...giftPool.values()].map(toCard);

  return (
    <main className={`vw-page ${holidayFontClass}`}>
      <Header />

      {/* Scenes 1–3: Dimensional Hero + Traveling Dress Atelier + Pop-Out Cards */}
      <ValentineInteractiveExperience
        moods={moods}
        moments={moments}
        accessories={stylingAccessories}
        hideLegacyStyler
      />

      {/* Trust Strip */}
      <section className="vw-trust" aria-label="Why shop Valentine's Day at AMB Boutique">
        <div className="vw-wrap">
          <div>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 27s-10-6.2-10-13.6A5.7 5.7 0 0 1 16 9.5a5.7 5.7 0 0 1 10 3.9C26 20.8 16 27 16 27z" />
            </svg>
            <p>
              <strong>Up to {top.percent}% off Spend &amp; Save</strong>
              <span>Applied automatically at checkout</span>
            </p>
          </div>
          <div>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M3 10h16v12H3zM19 14h6l4 4v4H19z" />
              <circle cx="8" cy="24" r="2.5" />
              <circle cx="24" cy="24" r="2.5" />
            </svg>
            <p>
              <strong>Free U.S. delivery</strong>
              <span>On orders over ${US_FREE_SHIPPING_THRESHOLD_USD}</span>
            </p>
          </div>
          <div>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M9 11H23l2 16H7z" />
              <path d="M12 11V9a4 4 0 0 1 8 0v2M12 19l3 3 5-6" />
            </svg>
            <p>
              <strong>Easy 30-day returns</strong>
              <span>Plus Fit Studio size guidance in 20s</span>
            </p>
          </div>
          <div>
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <rect x="4" y="9" width="24" height="15" rx="2" />
              <path d="M4 14h24M9 19h6" />
            </svg>
            <p>
              <strong>Instant E-Gift Cards</strong>
              <span>Delivered by email in minutes with your note</span>
            </p>
          </div>
        </div>
      </section>

      {/* U.S. February 14 Delivery Cut-Off Countdown */}
      <ValentineCountdown endsAt={VALENTINE_US_ORDER_CUTOFF_END} />

      {/* Sections A, B & C: Editorial Cast (4 Rotating Looks) + Dual-Mode 5-Shelf Wardrobe Cabinet + 360° Studio Inspector */}
      <ValentineAtelierShowcase
        castLooks={editorial.castLooks}
        wardrobe={editorial.wardrobe}
        spinIcons={editorial.spinIcons}
        market={market}
      />

      {/* Section D: Kinetic Multi-Column Catalog Wall (60+ real in-stock pieces with Quick-Add) */}
      <ValentineKineticWall
        items={editorial.wallItems}
        totalEligibleCount={editorial.totalEligibleCount}
        market={market}
      />

      {/* Section E: The Valentine Index (8 numbered rows with silk wipe & 5-photo fan preview) */}
      <ValentineEditorialIndex rows={editorial.indexRows} />

      {/* Section F: Up Close — Craft, Fabric & Handbag Interiors (draggable detail strip) */}
      <ValentineUpCloseStrip items={editorial.closeUpItems} />

      {/* Circular Edit Navigation Rings */}
      <section className="vw-section">
        <div className="vw-wrap">
          <div className="vw-head vw-center">
            <div>
              <p className="vw-eyebrow vw-berry">Curated for February 14</p>
              <h2>Shop by Valentine edit</h2>
            </div>
          </div>
          <div className="vw-cats">
            {categories.map((cat) => (
              <Link className="vw-cat" href={cat.href} key={cat.label}>
                <span
                  className={`vw-ring${cat.contain ? " contain" : ""}${cat.giftCard ? " gift" : ""}`}
                >
                  {cat.image ? (
                    <Image src={cat.image} alt="" fill sizes="(max-width: 720px) 30vw, 168px" />
                  ) : (
                    <span className="vw-ring-card" aria-hidden="true">
                      <b>AMB</b>
                      <small>Valentine card</small>
                    </span>
                  )}
                </span>
                <span>{cat.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Offers & Seasonal Edits Rail */}
      <ValentinePromoRail eyebrow="Offers & date-night edits" title="Made for Valentine's season">
        <article className="vw-promo">
          <Link
            className="vw-media"
            href="/valentine"
            aria-label={`Spend and save, up to ${top.percent}% off`}
          >
            <span className="vw-gfx crimson">
              <span className="vw-script">Spend &amp; Save</span>
              <span className="vw-sub">Up to {top.percent}% off</span>
              <span className="vw-tiers" aria-hidden="true">
                {discountTiers.map((tier) => (
                  <span key={tier.threshold}>
                    <b>{tier.percent}%</b>${tier.threshold}
                  </span>
                ))}
              </span>
            </span>
          </Link>
          <div className="vw-body">
            <h3>Pair her dress &amp; bag, save automatically</h3>
            <p>
              Spend ${discountTiers[0].threshold} and save {discountTiers[0].percent}%, up to{" "}
              {top.percent}% off at ${top.threshold}. No code required.
            </p>
            <Link className="vw-u-link" href="/valentine">
              Shop the edit
            </Link>
          </div>
        </article>

        <article className="vw-promo">
          <Link className="vw-media" href="/gift-cards" aria-label="AMB Valentine e-gift cards">
            <span className="vw-gfx rose-gold">
              <span className="vw-giftcard-face">
                <span>
                  AMB<small>BOUTIQUE</small>
                </span>
                <b>$25–$500</b>
                <small>Valentine E-Gift Card</small>
              </span>
            </span>
          </Link>
          <div className="vw-body">
            <h3>Let her choose the exact dress</h3>
            <p>
              Arrives in her inbox in minutes with your personal love note. Never expires, zero fees.
            </p>
            <Link className="vw-u-link" href="/gift-cards">
              Send a gift card
            </Link>
          </div>
        </article>

        <article className="vw-promo">
          <div className="vw-media">
            <span className="vw-gfx bordeaux">
              <span className="vw-script">First Date</span>
              <span className="vw-sub">{FIRST_ORDER_DISCOUNT_PERCENT}% off your first order</span>
            </span>
          </div>
          <div className="vw-body">
            <h3>New to AMB? Enjoy {FIRST_ORDER_DISCOUNT_PERCENT}% off</h3>
            <p>Tap below to copy and apply your welcome offer to your bag.</p>
            <ValentineCopyCode code={FIRST_ORDER_CODE} />
          </div>
        </article>

        {p.coraRedBag && (
          <article className="vw-promo">
            <Link className="vw-media contain" href="/valentine/bow-heels-and-bags">
              <Image
                src={p.coraRedBag.images![0]}
                alt={p.coraRedBag.name}
                fill
                sizes="(max-width: 520px) 82vw, (max-width: 1080px) 45vw, 30vw"
              />
            </Link>
            <div className="vw-body">
              <h3>No size needed: red handbags</h3>
              <p>
                {p.coraRedBag.name}, <ValentineMoney usd={p.coraRedBag.price} />. Effortless gifting.
              </p>
              <Link className="vw-u-link" href="/valentine/bow-heels-and-bags">
                Shop bags &amp; heels
              </Link>
            </div>
          </article>
        )}
      </ValentinePromoRail>

      {/* Filterable Gift Guide */}
      <ValentineGiftGuide products={giftProducts} />

      {/* Wax-Seal E-Gift Card Band */}
      <section className="vw-giftband" aria-label="Valentine e-gift card">
        <div className="vw-wrap">
          <div className="vw-giftband-visual" aria-hidden="true">
            <div className="vw-giftband-card">
              <span>
                AMB<small>BOUTIQUE</small>
              </span>
              <b>$150</b>
              <small>For February 14</small>
            </div>
            <img className="vw-giftband-seal" src="/valentine/prop-wax-seal.webp" alt="" />
          </div>
          <div>
            <p className="vw-eyebrow vw-gold">Immediate delivery · Even on February 14</p>
            <h2>Give an AMB Valentine e-gift card</h2>
            <p>
              Choose any amount from $25 to $500, add a personal message and send it straight to her
              email in minutes. Works seamlessly alongside Spend &amp; Save offers.
            </p>
            <div className="vw-ctas">
              <Link className="vw-btn vw-btn-glow" href="/gift-cards">
                Send an E-Gift Card
              </Link>
              <Link className="vw-btn vw-btn-line" href="/gift-cards#balance">
                Check Balance
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* U.S. Valentine's Day FAQ */}
      <section className="vw-section">
        <div className="vw-wrap vw-faq">
          <aside>
            <p className="vw-eyebrow vw-berry">Valentine concierge</p>
            <h2>Before you order</h2>
            <p>
              Need sizing advice or gift help? Write to info@ambboutique.online and our team will
              help you pick the right piece.
            </p>
          </aside>
          <div className="vw-acc">
            <details open>
              <summary>When should I order for U.S. Valentine&apos;s Day delivery?</summary>
              <p>
                U.S. orders are delivered in an estimated 12–18 business days after one business day
                of preparation. Place your U.S. order by January 19 to arrive before February 14.
                Shopping closer to Valentine&apos;s Day? Our e-gift card arrives by email in minutes.
              </p>
            </details>
            <details>
              <summary>Is U.S. shipping complimentary?</summary>
              <p>
                Yes — standard tracked U.S. delivery is complimentary on orders over $
                {US_FREE_SHIPPING_THRESHOLD_USD} (otherwise from $9.95). We also ship tracked to
                Canada, the UK, Australia and New Zealand.
              </p>
            </details>
            <details>
              <summary>How does Spend &amp; Save work on date-night looks?</summary>
              <p>
                {discountTiers.map((t) => `$${t.threshold} saves ${t.percent}%`).join(", ")} on
                eligible pieces, applied automatically at checkout. Offers don&apos;t stack — if you
                enter {FIRST_ORDER_CODE}, checkout automatically gives you whichever discount saves
                you more.
              </p>
            </details>
            <details>
              <summary>What if I&apos;m gifting and unsure of her size?</summary>
              <p>
                Handbags, clutches and jewelry require zero sizing guesswork, and all eligible orders
                include 30-day returns. If she&apos;s picking her own dress, Fit Studio recommends
                her best AMB size in 20 seconds, or an e-gift card lets her choose.
              </p>
            </details>
          </div>
        </div>
      </section>

      {/* Long-Tail SEO, GEO & RAG Citable Summary + Style Guide Mesh */}
      <HomeSeoGeoBlock mode="valentine" market={market} />

      {/* Section G: Scroll-Driven Crimson Velvet Curtain & Wax-Seal Finale (revealing VALENTINE Wordmark & Private List Newsletter) */}
      <ValentineVelvetCurtainFinale market={market} newsletterSlot={<NewsletterForm />} />

      <Footer />
    </main>
  );
}
