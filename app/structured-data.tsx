import { SITE_URL as siteUrl } from "./site";
import { marketList, merchantReturnPolicy } from "./seo-policies";
import { shipToSlug } from "./ship-to/data";

export function StructuredData() {
  const servedCountries = [
    { "@type": "Country", name: "United States" },
    { "@type": "Country", name: "Canada" },
    { "@type": "Country", name: "United Kingdom" },
    { "@type": "Country", name: "Australia" },
    { "@type": "Country", name: "New Zealand" },
  ];

  const organization = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": `${siteUrl}/#store`,
    name: "AMB BOUTIQUE",
    alternateName: "AMB Boutique",
    url: siteUrl,
    email: "info@ambboutique.online",
    image: `${siteUrl}/images/hero-01.webp`,
    description: "AMB BOUTIQUE is an online women’s fashion boutique offering dresses, rompers, playsuits, skirts, tops, knitwear, bags, heels, shoes and accessories with international delivery.",
    founder: { "@type": "Person", name: "Ana Paula Maciel" },
    areaServed: servedCountries,
    currenciesAccepted: ["USD", "CAD", "GBP", "AUD", "NZD"],
    contactPoint: {
      "@type": "ContactPoint",
      email: "info@ambboutique.online",
      contactType: "customer service",
      availableLanguage: "English",
      areaServed: servedCountries,
    },
    hasMerchantReturnPolicy: merchantReturnPolicy,
    hasShippingService: marketList().map((market) => ({
      "@type": "ShippingService",
      name: `Tracked delivery to ${market.country}`,
      url: `${siteUrl}/ship-to/${shipToSlug[market.code]}`,
    })),
    knowsAbout: [
      "Women’s dresses",
      "Wedding guest dresses",
      "Winter wedding guest dresses (US, Canada & UK)",
      "Summer wedding guest, race-day & winery dresses (Australia & New Zealand)",
      "Christmas party & New Year’s Eve sequin dresses",
      "UK occasionwear, hen party & registry wedding guest dresses",
      "Formal evening gowns, prom & school ball dresses",
      "Valentine’s Day dresses",
      "Winter & summer date-night dresses",
      "Double-breasted blazer midi dresses",
      "Sweater & rib-knit midi dresses",
      "Satin slip & halter maxi dresses",
      "Linen rompers, playsuits & matching co-ord sets",
      "Burgundy & wine evening dresses",
      "Belted faux-leather coats & evening outerwear",
      "Galentine’s Day outfits",
      "Boutique Valentine’s Day gifts for her under $100",
      "Women’s quilted handbags & clutches",
      "Women’s slingback & pointed heels",
    ],
    sameAs: ["https://www.instagram.com/ambb.outique/"],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "AMB BOUTIQUE Women’s Fashion",
      itemListElement: [
        { "@type": "OfferCatalog", name: "The Valentine’s Day U.S. Winter Edit", url: `${siteUrl}/valentine` },
        { "@type": "OfferCatalog", name: "New In Women’s Arrivals", url: `${siteUrl}/collections/new-in` },
        { "@type": "OfferCatalog", name: "Women’s Dresses", url: `${siteUrl}/collections/dresses` },
        { "@type": "OfferCatalog", name: "Women’s Knitwear & Sweater Dresses", url: `${siteUrl}/collections/knitwear` },
        { "@type": "OfferCatalog", name: "Women’s Rompers & Playsuits", url: `${siteUrl}/collections/rompers-playsuits` },
        { "@type": "OfferCatalog", name: "Women’s Skirts", url: `${siteUrl}/collections/skirts` },
        { "@type": "OfferCatalog", name: "Women’s Tops & Blouses", url: `${siteUrl}/collections/tops-blouses` },
        { "@type": "OfferCatalog", name: "Women’s Bags & Clutches", url: `${siteUrl}/collections/bags` },
        { "@type": "OfferCatalog", name: "Women’s Heels & Shoes", url: `${siteUrl}/collections/heels` },
        { "@type": "OfferCatalog", name: "Style & Occasion Buying Guides", url: `${siteUrl}/guides` },
      ],
    },
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: "AMB BOUTIQUE",
    alternateName: "AMB Boutique",
    url: siteUrl,
    description: "Shop women’s fashion online from AMB BOUTIQUE, delivered to the US, Canada, UK, Australia and New Zealand.",
    publisher: { "@id": `${siteUrl}/#store` },
    inLanguage: "en",
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }}/>
  </>;
}
