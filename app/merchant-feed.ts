// Feeds do Google Merchant: EUA (USD, frete dos 5 países) e um por país (moeda local, link /uk/products/...).
import { productForSize } from "./product-pricing";
import { products, type Product } from "./data";
import { convertFromUsd, deliveryWindows, getShippingQuotes, marketCodes, markets, type MarketCode } from "./commerce";
import { localizedPath } from "./market-path";
import { createHash } from "node:crypto";
import { HANDLING_DAYS, isoCountry } from "./seo-policies";
import {
  getGoogleProductCategory,
  getMerchantAdditionalImages,
  getMerchantImage,
  merchantSiteUrl,
  merchantVariantLink,
} from "./merchant";


function xml(value: string | number) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function clean(value: string | undefined, fallback: string) {
  return (value || fallback).replace(/\s+/g, " ").trim();
}

function safePart(value: string | number) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function variantId(product: Product, size?: string, heelHeightCm?: number) {
  const suffix = [size ? `s-${safePart(size)}` : "", heelHeightCm !== undefined ? `h-${safePart(heelHeightCm)}` : ""].filter(Boolean).join("-");
  const full = `amb-${safePart(product.slug)}${suffix ? `-${suffix}` : ""}`;
  if (full.length <= 50) return full;
  // Cortar em 50 juntava peças/tamanhos diferentes no mesmo id (759 itens descartados pelo Merchant).
  // Prefixo legível + hash do id completo: até 50 caracteres e único.
  return `${full.slice(0, 41).replace(/-+$/, "")}-${createHash("sha1").update(full).digest("hex").slice(0, 8)}`;
}

function variantOption(name: string, value: string | number) {
  return `<g:variant_option><g:name>${xml(name)}</g:name><g:value>${xml(value)}</g:value></g:variant_option>`;
}

/** Linhas g:shipping (mesma tabela do checkout). EUA: os 5 países em USD; país: só ele, na moeda dele. */
export function merchantShippingXml(product: Product, market: MarketCode = "US") {
  const currency = markets[market].currency;
  const destinations = product.shipsToUsOnly || market !== "US" ? [market] : marketCodes;
  return destinations.map((destination) => {
    const quote = getShippingQuotes(destination, product.price, product.weightOz || 12)[0];
    const amount = convertFromUsd(quote.amountUsd, market);
    return `<g:shipping><g:country>${isoCountry[destination]}</g:country><g:service>${xml(quote.label)}</g:service><g:price>${amount.toFixed(2)} ${currency}</g:price><g:min_handling_time>${HANDLING_DAYS.min}</g:min_handling_time><g:max_handling_time>${HANDLING_DAYS.max}</g:max_handling_time><g:min_transit_time>${deliveryWindows[destination].min}</g:min_transit_time><g:max_transit_time>${deliveryWindows[destination].max}</g:max_transit_time></g:shipping>`;
  });
}

function commonFields(product: Product, title: string, link: string, image: string, availability: "in_stock" | "out_of_stock", market: MarketCode) {
  const description = clean(product.description, `${product.name} from AMB BOUTIQUE, an online women’s fashion boutique.`).slice(0, 5000);
  const color = product.colorNames?.filter(Boolean).slice(0, 3).join("/");
  const currency = markets[market].currency;
  const additionalImages = getMerchantAdditionalImages(product);

  return [
    `<g:title>${xml(title.slice(0, 150))}</g:title>`,
    `<g:description>${xml(description)}</g:description>`,
    `<g:link>${xml(link)}</g:link>`,
    `<g:image_link>${xml(image)}</g:image_link>`,
    ...additionalImages.map((item) => `<g:additional_image_link>${xml(item)}</g:additional_image_link>`),
    `<g:availability>${availability}</g:availability>`,
    `<g:condition>new</g:condition>`,
    `<g:price>${convertFromUsd(product.price, market).toFixed(2)} ${currency}</g:price>`,
    `<g:brand>${xml(product.vendor || "AMB BOUTIQUE")}</g:brand>`,
    `<g:gender>female</g:gender>`,
    `<g:age_group>adult</g:age_group>`,
    color ? `<g:color>${xml(color)}</g:color>` : "",
    `<g:google_product_category>${xml(getGoogleProductCategory(product))}</g:google_product_category>`,
    `<g:product_type>${xml(`Women > ${product.category}${product.subcategory ? ` > ${product.subcategory}` : ""}`)}</g:product_type>`,
    product.weightOz ? `<g:shipping_weight>${product.weightOz.toFixed(2)} oz</g:shipping_weight>` : "",
    ...merchantShippingXml(product, market),
    product.materials ? `<g:material>${xml(clean(product.materials, "").slice(0, 200))}</g:material>` : "",
    `<g:identifier_exists>no</g:identifier_exists>`,
  ].filter(Boolean).join("\n");
}

function productItems(product: Product, market: MarketCode) {
  if (product.shipsToUsOnly && market !== "US") return [];
  const link = (size?: string, heel?: number) => {
    const url = new URL(merchantVariantLink(product, size, heel));
    return `${merchantSiteUrl}${localizedPath(url.pathname, market)}${url.search}`;
  };
  const image = getMerchantImage(product);
  if (!image || typeof product.stock !== "number") return [];

  if (product.shoeVariants?.length) {
    return product.shoeVariants.flatMap((variant) => variant.sizes.map((size) => {
      const title = `${product.name} - Size ${size} - ${variant.heelHeightCm} cm heel`;
      const itemLink = link(size, variant.heelHeightCm);
      return `<item>
<g:id>${xml(variantId(product, size, variant.heelHeightCm))}</g:id>
${commonFields(product, title, itemLink, image, variant.stock > 0 ? "in_stock" : "out_of_stock", market)}
<g:size>${xml(size)}</g:size>
<g:size_system>EU</g:size_system>
<g:size_type>regular</g:size_type>
<g:item_group_id>${xml(product.slug.slice(0, 50))}</g:item_group_id>
<g:item_group_title>${xml(product.name.slice(0, 150))}</g:item_group_title>
${variantOption("size", size)}
${variantOption("heel height", `${variant.heelHeightCm} cm`)}
<g:custom_label_0>${xml(`${variant.heelHeightCm}cm heel`)}</g:custom_label_0>
</item>`;
    }));
  }

  if (product.sizes?.length) {
    return product.sizes.map((size) => {
      const title = `${product.name} - Size ${size}`;
      const itemLink = link(size, product.heelHeightCm);
      return `<item>
<g:id>${xml(variantId(product, size, product.heelHeightCm))}</g:id>
${commonFields(productForSize(product, size), title, itemLink, image, product.stock! > 0 ? "in_stock" : "out_of_stock", market)}
<g:size>${xml(size)}</g:size>
<g:size_system>${product.category === "Shoes" ? "EU" : "US"}</g:size_system>
<g:size_type>${/\d\s?W$/i.test(size.trim()) ? "plus" : "regular"}</g:size_type>
<g:item_group_id>${xml(product.slug.slice(0, 50))}</g:item_group_id>
<g:item_group_title>${xml(product.name.slice(0, 150))}</g:item_group_title>
${variantOption("size", size)}
</item>`;
    });
  }

  return [`<item>
<g:id>${xml(variantId(product))}</g:id>
${commonFields(product, product.name, link(), image, product.stock > 0 ? "in_stock" : "out_of_stock", market)}
</item>`];
}

export function buildMerchantFeed(market: MarketCode = "US") {
  const items = products.flatMap((product) => product.price > 0 ? productItems(product, market) : []);
  const where = market === "US" ? "" : ` · ${markets[market].country} (${markets[market].currency})`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>AMB BOUTIQUE Product Feed${where}</title>
<link>${merchantSiteUrl}${market === "US" ? "" : localizedPath("/", market)}</link>
<description>Women’s fashion products available from AMB BOUTIQUE.</description>
${items.join("\n")}
</channel>
</rss>`;
}

export function merchantFeedResponse(market: MarketCode = "US") {
  return new Response(buildMerchantFeed(market), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
