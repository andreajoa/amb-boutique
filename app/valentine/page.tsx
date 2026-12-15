import type { Metadata } from "next";
import { products } from "../data";
import { discountTiers, US_FREE_SHIPPING_THRESHOLD_USD } from "../commerce";
import { CollectionsClient } from "../collections/collections-client";
import { toCollectionProducts } from "../collections/collection-products";
import { allValentineProducts } from "./edits";
import { ValentineSeoSection, valentineMarkdownUrl } from "./valentine-seo";
import { valentineDeliveryOpen } from "./window";
import { ValentinePreviewProvider } from "../valentine-window/valentine-context";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "The Valentine's Day Edit: Winter Date-Night Dresses, Knits, Bags & Gifts",
  description: "AMB BOUTIQUE U.S. Valentine's Day Edit: crimson blazer dresses, blush winter knits, wine rib-knit midis, quilted handbags, heels and instant e-gift cards.",
  alternates: {
    canonical: "/valentine",
    types: { "text/markdown": valentineMarkdownUrl() },
  },
};

export default function ValentinePage() {
  const items = allValentineProducts(products);
  const top = discountTiers.at(-1)!;
  const beforeCutoff = valentineDeliveryOpen();
  const deliveryLine = beforeCutoff
    ? "U.S. orders placed by January 19 arrive before February 14."
    : "Standard Valentine delivery cut-off has passed; an AMB e-gift card arrives by email in minutes.";
  const notice = `${deliveryLine} Spend & Save up to ${top.percent}% off applied automatically at checkout. Free U.S. delivery over $${US_FREE_SHIPPING_THRESHOLD_USD}. 30-day returns.`;

  return (
    <ValentinePreviewProvider persistSession={false}>
      <CollectionsClient
        products={toCollectionProducts(items)}
        title="The Valentine's Day Edit"
        eyebrow="FEBRUARY 14 · U.S. WINTER EDITION"
        subtitle="Crimson blazer tailoring, soft blush sweater midis, midnight wine rib-knits, handbags and heels curated for dinner, Galentine's and gifting."
        notice={notice}
        signup={false}
        seoFooter={<ValentineSeoSection items={items} />}
      />
    </ValentinePreviewProvider>
  );
}
