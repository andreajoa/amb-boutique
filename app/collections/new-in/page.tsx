import type { Metadata } from "next";
import { products } from "../../data";
import { HomeSeoGeoBlock } from "../../home-seo-geo";
import { isNewArrival } from "../../storefront-products";
import { valentineWindowActive } from "../../valentine/window";
import { CollectionsClient } from "../collections-client";
import { toCollectionProducts } from "../collection-products";

// Layout de fim de ano até 01/01/2027; Valentine's Day de 02/01 a 14/02/2027: regenera de hora em hora sozinho.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "New In: Latest Occasion Dresses, Winter Knits, Blazer Midis & Handbags",
  description: "Shop the newest AMB BOUTIQUE arrivals: winter date-night blazer dresses, soft blush and wine rib-knit sweater midis, belted coats, quilted bags and heels.",
  alternates: { canonical: "/collections/new-in" },
};

export default function NewInPage() {
  const arrivals = toCollectionProducts(products.filter(isNewArrival));
  const mode = valentineWindowActive() ? "valentine" : "current";

  return (
    <CollectionsClient
      products={arrivals}
      initialNewOnly
      initialSort="newest"
      title="New In"
      seoFooter={<HomeSeoGeoBlock mode={mode} />}
    />
  );
}
