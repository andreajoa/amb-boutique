import { notFound, redirect } from "next/navigation";
import { products } from "../../data";
import { productPrice } from "../../product-pricing";
import { stockForSize } from "../../product-inventory";
import { getPreparationNotice } from "../../product-fulfillment";
import { getProductDeliveryWindows } from "../../product-delivery";
import { resolveCustomerDeliveryWindow } from "../../product-delivery-shared";
import { resolveShoeProductSlug } from "../../shoe-products";
import { getShippingQuotes } from "../../commerce";
import { getMerchantAdditionalImages, getMerchantImage } from "../../merchant";
import ProductDetail from "./product-detail";
import HolidayProductDetail from "../../holiday-window/holiday-product";
import { holidayWindowActive } from "../../holiday/window";
import { CatalogSeed } from "../../store-provider";
import { getProductPageSeed } from "../../store-catalog";
import type { Metadata } from "next";

// 10 min: a página de fim de ano troca sozinha pela atual em 02/01/2027 sem novo deploy.
export const revalidate = 600;

const siteUrl = "https://ambboutique.online";
const servedMarkets = ["US", "CA", "GB", "AU", "NZ"];

type ProductPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ size?: string; heel?: string }>;
};

export async function generateMetadata({ params }: Pick<ProductPageProps, "params">): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  if (!product) return {};

  const description = product.description || `${product.name} by AMB BOUTIQUE. Shop contemporary women’s ${product.category.toLowerCase()} curated in San Diego with delivery to the US, Canada, UK, Australia and New Zealand.`;
  const socialImage = getMerchantImage(product) || "/images/product-gallery.webp";

  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title: `${product.name} | AMB BOUTIQUE`,
      description,
      url: `/products/${product.slug}`,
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

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();

  const requestedHeel = query.heel === undefined ? undefined : Number(query.heel);
  const initialHeelHeightCm = Number.isFinite(requestedHeel) ? requestedHeel : undefined;
  const heightSlug = resolveShoeProductSlug(slug, initialHeelHeightCm);
  if (heightSlug && heightSlug !== slug) {
    const sizeQuery = query.size ? `?${new URLSearchParams({ size: query.size })}` : "";
    redirect(`/products/${heightSlug}${sizeQuery}`);
  }
  const selectedShoeVariant = product.shoeVariants?.find((variant) => variant.heelHeightCm === initialHeelHeightCm);
  const pricingSizes = product.sizes || [];
  const pricingSize = query.size && pricingSizes.includes(query.size)
    ? query.size
    : pricingSizes[Math.min(1, pricingSizes.length - 1)];
  const activeStock = stockForSize({ slug: product.slug, stock: selectedShoeVariant?.stock ?? product.stock }, pricingSize || "");
  const selectedPrice = productPrice(product, pricingSize);
  const pageUrl = `${siteUrl}/products/${product.slug}`;
  const merchantPrimary = getMerchantImage(product);
  const productImages = merchantPrimary
    ? [merchantPrimary, ...getMerchantAdditionalImages(product)]
    : [`${siteUrl}/images/product-gallery.webp`];
  const usShipping = getShippingQuotes("US", selectedPrice, product.weightOz || 12)[0];
  const preparationNotice = getPreparationNotice(product);
  const initialDeliveryWindows = await getProductDeliveryWindows(product.slug);
  const usResolvedDelivery = resolveCustomerDeliveryWindow("US", initialDeliveryWindows?.US);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${pageUrl}#product`,
    url: pageUrl,
    name: product.name,
    description: product.description || `${product.name}, a contemporary women’s ${product.category.toLowerCase()} style curated by AMB BOUTIQUE in San Diego.`,
    sku: `AMB-${product.slug.toUpperCase()}`,
    brand: { "@type": "Brand", name: product.vendor || "AMB BOUTIQUE" },
    category: `Women’s ${product.category}`,
    image: productImages,
    ...(product.colorNames?.length ? { color: product.colorNames.join(", ") } : {}),
    ...(product.materials ? { material: product.materials } : {}),
    ...(query.size ? { size: query.size } : {}),
    audience: { "@type": "PeopleAudience", suggestedGender: "female", suggestedMinAge: 18 },
    offers: {
      "@type": "Offer",
      url: pageUrl,
      priceCurrency: "USD",
      price: selectedPrice.toFixed(2),
      availability: activeStock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      eligibleRegion: servedMarkets,
      seller: { "@id": `${siteUrl}/#store` },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "US" },
        shippingRate: { "@type": "MonetaryAmount", value: usShipping.amountUsd.toFixed(2), currency: "USD" },
        ...(!preparationNotice ? { deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: usResolvedDelivery.prepMin, maxValue: usResolvedDelivery.prepMax, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: usResolvedDelivery.transitMin, maxValue: usResolvedDelivery.transitMax, unitCode: "DAY" },
        } } : {}),
      },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: product.category, item: `${siteUrl}/collections` },
      { "@type": "ListItem", position: 3, name: product.name, item: pageUrl },
    ],
  };

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}/>
    <CatalogSeed products={getProductPageSeed(product.slug)}>
    {holidayWindowActive() ? <HolidayProductDetail
      product={product}
      initialSize={query.size}
      initialHeelHeightCm={initialHeelHeightCm}
      initialDeliveryWindows={initialDeliveryWindows}
    /> : <ProductDetail
      product={product}
      initialSize={query.size}
      initialHeelHeightCm={initialHeelHeightCm}
      initialDeliveryWindows={initialDeliveryWindows}
    />}
    </CatalogSeed>
  </>;
}

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}
