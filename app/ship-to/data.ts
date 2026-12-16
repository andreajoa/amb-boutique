import type { MarketCode } from "../commerce";

// Páginas "ship to <país>": respondem às buscas de cauda longa "online boutique that ships to Australia",
// "women's dresses delivered to the UK" etc. Números (prazo, frete, moeda) vêm de commerce.ts — nunca escrever à mão.
export type ShipToPage = {
  code: MarketCode;
  slug: string;
  country: string;
  demonym: string;
  title: string;
  metaTitle: string;
  description: string;
  intro: string;
  seasonNote: string;
  sizeNote: string;
  dutiesNote: string;
  searches: string[];
  guideSlugs: string[];
};

export const shipToSlug: Record<MarketCode, string> = {
  US: "united-states",
  CA: "canada",
  UK: "united-kingdom",
  AU: "australia",
  NZ: "new-zealand",
};

export const shipToPages: ShipToPage[] = [
  {
    code: "US",
    slug: shipToSlug.US,
    country: "United States",
    demonym: "American",
    title: "Women’s Online Boutique with Delivery Across the United States",
    metaTitle: "Women’s Online Boutique, US Delivery",
    description: "Shop AMB BOUTIQUE dresses, sets, bags and heels with tracked delivery to all 50 states, complimentary US shipping from $99 and 30-day returns.",
    intro: "AMB BOUTIQUE ships women’s dresses, matching sets, rompers, bags and heels to every US state with tracking. Prices are in US dollars, standard delivery is complimentary on orders of $99 or more, and every order can be returned within 30 days of delivery.",
    seasonNote: "December to February is wedding-guest, holiday-party and New Year’s Eve season in most of the US, while Florida, Texas, Arizona and Southern California still dress for warm evenings — the velvet, satin and linen edits below cover both.",
    sizeNote: "Clothing is listed in US sizes (XS–XL, numeric 2–16 and many styles to 26W). Each product page has a Size Finder built from that style’s own garment measurements.",
    dutiesNote: "Orders ship within the United States, so there are no import duties to pay on delivery.",
    searches: ["online boutique dresses with free shipping over $99", "winter wedding guest & Valentine’s date-night dresses US", "women’s boutique with 30-day returns"],
    guideSlugs: ["winter-wedding-guest-dresses", "valentines-day-dresses-winter-date-night", "blazer-dresses-for-date-night-and-cocktails", "winter-coats-and-evening-outerwear", "formal-prom-and-school-ball-gowns"],
  },
  {
    code: "CA",
    slug: shipToSlug.CA,
    country: "Canada",
    demonym: "Canadian",
    title: "Women’s Dresses and Boutique Fashion Delivered to Canada",
    metaTitle: "Women’s Boutique Dresses Shipped to Canada",
    description: "AMB BOUTIQUE delivers women’s dresses, sets, bags and heels to Canada with prices in CAD, tracked shipping and 30-day returns.",
    intro: "Shopping from Canada? AMB BOUTIQUE ships to every province and territory with tracking. Choose CAD in the currency menu to see prices in Canadian dollars; checkout charges in CAD and shows the delivery cost for your parcel before you pay.",
    seasonNote: "Canadian winter calls for long sleeves, velvet and satin layered under a coat — our winter wedding guest and velvet edits are built for exactly that, while the matching sets work for a sun holiday.",
    sizeNote: "Canada uses the same women’s clothing sizes as the US (XS–XL and numeric 2–16, many styles to 26W), so you can order your usual size. Use the Size Finder on each product page for that style’s measurements.",
    dutiesNote: "Canadian customers are responsible for any GST/HST, import duties and brokerage fees charged on arrival unless checkout says they are included.",
    searches: ["online boutique that ships to Canada", "winter wedding guest & sweater dresses Canada in CAD", "holiday & Valentine’s date-night dresses Canada"],
    guideSlugs: ["winter-wedding-guest-dresses", "sweater-dresses", "winter-coats-and-evening-outerwear", "valentines-day-dresses-winter-date-night", "formal-prom-and-school-ball-gowns"],
  },
  {
    code: "UK",
    slug: shipToSlug.UK,
    country: "United Kingdom",
    demonym: "British",
    title: "Women’s Dresses and Occasionwear Delivered to the UK",
    metaTitle: "Women’s Occasion Dresses Delivered to the UK",
    description: "Shop AMB BOUTIQUE occasion dresses, Christmas party dresses, bags and heels with prices in GBP, tracked UK delivery and 30-day returns.",
    intro: "AMB BOUTIQUE delivers to England, Scotland, Wales and Northern Ireland with tracking. Select GBP in the currency menu to browse in pounds; checkout charges in GBP and shows the delivery cost for your parcel before payment.",
    seasonNote: "Christmas party season, winter weddings and New Year’s Eve run from late November to January in the UK. Velvet midis, sequin dresses and satin slip dresses with a long-sleeve layer are the pieces most of our UK shoppers browse.",
    sizeNote: "UK women’s sizes run four numbers above US sizes (US 4 ≈ UK 8, US 8 ≈ UK 12). Many styles also list combined US/UK/EU sizes, and every product page has a Size Finder based on that style’s measurements.",
    dutiesNote: "UK customers are responsible for any import VAT, duties and carrier handling fees charged on arrival unless checkout says they are included.",
    searches: ["Christmas party & hen do dresses delivered to the UK", "velvet & blazer midi dress UK delivery in GBP", "registry office & winter wedding guest dresses UK"],
    guideSlugs: ["christmas-party-dresses", "uk-occasion-hen-party-and-registry-dresses", "velvet-midi-dresses", "winter-wedding-guest-dresses", "blazer-dresses-for-date-night-and-cocktails"],
  },
  {
    code: "AU",
    slug: shipToSlug.AU,
    country: "Australia",
    demonym: "Australian",
    title: "Women’s Dresses and Boutique Fashion Delivered to Australia",
    metaTitle: "Women’s Boutique Dresses Shipped to Australia",
    description: "AMB BOUTIQUE ships summer dresses, wedding guest dresses, sets, bags and heels to Australia with prices in AUD, tracked delivery and 30-day returns.",
    intro: "AMB BOUTIQUE delivers to every Australian state and territory with tracking. Choose AUD in the currency menu to see prices in Australian dollars; checkout charges in AUD and shows the delivery cost for your parcel before you pay.",
    seasonNote: "December to February is summer in Australia — Christmas Day lunches, summer weddings, the races and beach holidays. Linen rompers, floral and halter maxi dresses and matching sets lead our Australian edit.",
    sizeNote: "Australian women’s sizes run four numbers above US sizes (US 6 ≈ AU 10, US 10 ≈ AU 14). Use the Size Finder on each product page, which is built from that style’s own measurements.",
    dutiesNote: "Australian customers are responsible for any GST, duties and fees charged on import unless checkout says they are included.",
    searches: ["online boutique that ships to Australia in AUD", "summer wedding guest, race day & winery dresses Australia", "summer Valentine’s date-night & Christmas Day outfits Australia"],
    guideSlugs: ["summer-wedding-guest-dresses", "garden-party-winery-and-race-day-dresses", "summer-date-night-and-valentines-dresses", "christmas-day-outfits-for-summer", "linen-rompers-and-playsuits"],
  },
  {
    code: "NZ",
    slug: shipToSlug.NZ,
    country: "New Zealand",
    demonym: "New Zealand",
    title: "Women’s Dresses and Boutique Fashion Delivered to New Zealand",
    metaTitle: "Women’s Boutique Dresses Shipped to New Zealand",
    description: "AMB BOUTIQUE ships summer dresses, wedding guest dresses, sets, bags and heels to New Zealand with prices in NZD, tracked delivery and 30-day returns.",
    intro: "AMB BOUTIQUE delivers across the North and South Islands with tracking. Select NZD in the currency menu to browse in New Zealand dollars; checkout charges in NZD and shows the delivery cost for your parcel before payment.",
    seasonNote: "New Zealand’s summer runs from December to February — Christmas by the beach, summer weddings and long evenings outdoors. Our floral and halter maxi dresses, linen playsuits and matching sets are chosen for that season.",
    sizeNote: "New Zealand women’s sizes follow Australian sizing, four numbers above US sizes (US 6 ≈ NZ 10). Every product page has a Size Finder built from that style’s own measurements.",
    dutiesNote: "New Zealand customers are responsible for any GST, duties and fees charged on import unless checkout says they are included.",
    searches: ["online boutique that ships to New Zealand in NZD", "summer wedding guest & vineyard dresses NZ", "school ball gowns & summer Valentine’s date-night dresses NZ"],
    guideSlugs: ["summer-wedding-guest-dresses", "summer-date-night-and-valentines-dresses", "formal-prom-and-school-ball-gowns", "christmas-day-outfits-for-summer", "halter-maxi-dresses"],
  },
];

export const findShipToPage = (slug: string) => shipToPages.find((page) => page.slug === slug);
