// Página de produto compartilhada pela loja dos EUA (/products) e pelas lojas por país (/uk/products...).
import { notFound, redirect } from "next/navigation";
import { categoryPages, products } from "../../data";
import { productPrice } from "../../product-pricing";
import { stockForSize } from "../../product-inventory";
import { getPreparationNotice } from "../../product-fulfillment";
import { getProductDeliveryWindows } from "../../product-delivery";
import { resolveCustomerDeliveryWindow } from "../../product-delivery-shared";
import { resolveShoeProductSlug } from "../../shoe-products";
import { merchantReturnPolicy, offerShippingDetails, servedIsoCountries } from "../../seo-policies";
import { getMerchantAdditionalImages, getMerchantImage } from "../../merchant";
import ProductDetail from "./product-detail";
import type { MarketCode } from "../../commerce";
import { convertFromUsd, markets } from "../../commerce";
import { localizedPath, pageAlternates } from "../../market-path";
import HolidayProductDetail from "../../holiday-window/holiday-product";
import { holidayWindowActive } from "../../holiday/window";
import { CatalogSeed } from "../../store-provider";
import { getProductPageSeed } from "../../store-catalog";
import Link from "next/link";
import { merchantId } from "../../merchant-id";
import { productFaqs, productGuides, productMetaDescription, productTitle } from "./product-seo";
import type { Metadata } from "next";

// 10 min: a página de fim de ano troca sozinha pela atual em 02/01/2027 sem novo deploy.

import { SITE_URL as siteUrl } from "../../site";

export type ProductPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ size?: string; heel?: string }>;
};

export async function productMetadata({ params }: Pick<ProductPageProps, "params">, market: MarketCode = "US"): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  if (!product || product.shipsToUsOnly && market !== "US") return {};

  // Única por cor e por país (as cores da mesma peça repetiam o mesmo texto).
  const description = productMetaDescription(product, market);
  const socialImage = getMerchantImage(product) || "/images/product-gallery.webp";

  return {
    title: productTitle(product),
    description,
    alternates: product.shipsToUsOnly
      ? { canonical: `${siteUrl}/products/${product.slug}` }
      : pageAlternates(`/products/${product.slug}`, market),
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title: `${product.name} | AMB BOUTIQUE`,
      description,
      url: localizedPath(`/products/${product.slug}`, market),
      locale: markets[market].locale.replace("-", "_"),
      images: [{ url: socialImage, alt: `${product.name} by AMB BOUTIQUE` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | AMB BOUTIQUE`,
      description,
      images: [socialImage],
    },
  };
}

export async function renderProductPage({ params, searchParams }: ProductPageProps, market: MarketCode = "US") {
  const { slug } = await params;
  const query = await searchParams;
  const product = products.find((item) => item.slug === slug);
  if (!product || product.shipsToUsOnly && market !== "US") notFound();

  const requestedHeel = query.heel === undefined ? undefined : Number(query.heel);
  const initialHeelHeightCm = Number.isFinite(requestedHeel) ? requestedHeel : undefined;
  const heightSlug = resolveShoeProductSlug(slug, initialHeelHeightCm);
  if (heightSlug && heightSlug !== slug) {
    const sizeQuery = query.size ? `?${new URLSearchParams({ size: query.size })}` : "";
    redirect(`${localizedPath(`/products/${heightSlug}`, market)}${sizeQuery}`);
  }
  const selectedShoeVariant = product.shoeVariants?.find((variant) => variant.heelHeightCm === initialHeelHeightCm);
  const pricingSizes = product.sizes || [];
  const pricingSize = query.size && pricingSizes.includes(query.size)
    ? query.size
    : pricingSizes[Math.min(1, pricingSizes.length - 1)];
  const activeStock = stockForSize({ slug: product.slug, stock: selectedShoeVariant?.stock ?? product.stock }, pricingSize || "");
  const selectedPrice = productPrice(product, pricingSize);
  const pageUrl = `${siteUrl}${localizedPath(`/products/${product.slug}`, market)}`;
  const merchantPrimary = getMerchantImage(product);
  const productImages = merchantPrimary
    ? [merchantPrimary, ...getMerchantAdditionalImages(product)]
    : [`${siteUrl}/images/product-gallery.webp`];
  const preparationNotice = getPreparationNotice(product);
  const initialDeliveryWindows = await getProductDeliveryWindows(product.slug);
  const usResolvedDelivery = resolveCustomerDeliveryWindow("US", initialDeliveryWindows?.US);

  const usShipping = (priceUsd: number) => offerShippingDetails(
    priceUsd,
    product.weightOz || 12,
    !preparationNotice ? { min: usResolvedDelivery.transitMin, max: usResolvedDelivery.transitMax } : undefined,
    market,
  ).filter((details) => !product.shipsToUsOnly || details.shippingDestination.addressCountry === "US");
  const offerFor = (priceUsd: number, inStock: boolean, url: string) => ({
    "@type": "Offer",
    url,
    // Na loja do país, o preço na moeda local é o mesmo que o checkout cobra (convertFromUsd).
    priceCurrency: markets[market].currency,
    price: convertFromUsd(priceUsd, market).toFixed(2),
    availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    eligibleRegion: product.shipsToUsOnly ? ["US"] : servedIsoCountries,
    seller: { "@id": `${siteUrl}/#store` },
    hasMerchantReturnPolicy: merchantReturnPolicy,
    shippingDetails: usShipping(priceUsd),
  });
  const description = product.description || `${product.name}, a contemporary women’s ${product.category.toLowerCase()} style curated by AMB BOUTIQUE.`;
  const sharedFields = {
    name: product.name,
    description: [description, product.materials ? `Materials: ${product.materials}` : "", product.care ? `Care: ${product.care}` : ""].filter(Boolean).join(" "),
    brand: { "@type": "Brand", name: product.vendor || "AMB BOUTIQUE" },
    category: `Women’s ${product.category}`,
    image: productImages,
    ...(product.colorNames?.length ? { color: product.colorNames.join(", ") } : {}),
    ...(product.materials ? { material: product.materials } : {}),
    audience: { "@type": "PeopleAudience", suggestedGender: "female", suggestedMinAge: 18 },
  };
  // Variantes por tamanho (Google lê ProductGroup + hasVariant): mesmo grupo e mesmos links ?size= do feed.
  const sizeVariants = !product.shoeVariants?.length && (product.sizes?.length || 0) > 1
    ? (product.sizes || []).flatMap((size) => {
      let price = 0;
      try { price = productPrice(product, size); } catch { return []; }
      if (!(price > 0)) return [];
      const url = `${pageUrl}?size=${encodeURIComponent(size)}`;
      return [{
        "@type": "Product",
        "@id": `${url}#variant`,
        name: `${product.name} — Size ${size}`,
        sku: `AMB-${product.slug.toUpperCase()}-${size.toUpperCase().replace(/[^A-Z0-9]+/g, "")}`,
        size,
        image: productImages[0],
        ...(product.colorNames?.length ? { color: product.colorNames.join(", ") } : {}),
        offers: offerFor(price, stockForSize({ slug: product.slug, stock: product.stock }, size) !== 0, url),
      }];
    })
    : [];
  // Peça esgotada sem preço não ganha schema de produto (Offer sem preço dá erro no Search Console).
  const productJsonLd = selectedPrice > 0 ? sizeVariants.length > 1 ? {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    "@id": `${pageUrl}#product`,
    url: pageUrl,
    ...sharedFields,
    productGroupID: market === "US" ? merchantId(`amb-${product.slug}-group`) : product.slug.slice(0, 50),
    variesBy: ["https://schema.org/size"],
    hasVariant: sizeVariants,
  } : {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${pageUrl}#product`,
    url: pageUrl,
    ...sharedFields,
    sku: `AMB-${product.slug.toUpperCase()}`,
    ...(query.size ? { size: query.size } : {}),
    offers: offerFor(selectedPrice, activeStock !== 0, pageUrl),
  } : undefined;

  const marketDelivery = resolveCustomerDeliveryWindow(market, initialDeliveryWindows?.[market]);
  const faqs = productFaqs(product, market, marketDelivery, preparationNotice, selectedPrice > 0 ? selectedPrice : product.price);
  const relatedGuides = productGuides(product, market);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a } })),
  };

  const categoryPage = categoryPages.find((page) => page.name === product.category && page.subcategory === product.subcategory)
    || categoryPages.find((page) => page.name === product.category && !page.subcategory);
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}${market === "US" ? "" : localizedPath("/", market)}` },
      { "@type": "ListItem", position: 2, name: categoryPage?.title || product.category, item: `${siteUrl}${localizedPath(`/collections${categoryPage ? `/${categoryPage.slug}` : ""}`, market)}` },
      { "@type": "ListItem", position: 3, name: product.name, item: pageUrl },
    ],
  };

  const answers = (
      <section className="product-answers shell" aria-labelledby="product-answers-title">
        <div className="product-answers-faq">
          <h2 id="product-answers-title">Questions about the {product.name}</h2>
          {faqs.map((faq) => <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
          <p className="product-answers-links"><Link href="/size-guide">Size guide</Link> · <Link href="/shipping">Shipping</Link> · <Link href="/returns">Returns</Link></p>
        </div>
        <nav className="product-answers-guides" aria-label="Style guides for this piece">
          <h2>Style it</h2>
          <ul>
            {relatedGuides.map((guide) => <li key={guide.slug}><Link href={localizedPath(`/guides/${guide.slug}`, market)}><span>{guide.eyebrow}</span><strong>{guide.title}</strong></Link></li>)}
            <li><Link href={localizedPath(`/collections${categoryPage ? `/${categoryPage.slug}` : ""}`, market)}><span>SHOP THE EDIT</span><strong>More {categoryPage?.title || `women’s ${product.category.toLowerCase()}`}</strong></Link></li>
          </ul>
        </nav>
      </section>
  );

  return <>
    {productJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}/>}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}/>
    <CatalogSeed products={getProductPageSeed(product.slug)}>
    {holidayWindowActive() ? <HolidayProductDetail
      product={product}
      initialSize={query.size}
      initialHeelHeightCm={initialHeelHeightCm}
      initialDeliveryWindows={initialDeliveryWindows}
      answers={answers}
    /> : <ProductDetail
      product={product}
      initialSize={query.size}
      initialHeelHeightCm={initialHeelHeightCm}
      initialDeliveryWindows={initialDeliveryWindows}
      answers={answers}
    />}
    </CatalogSeed>
  </>;
}

export function productStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}
