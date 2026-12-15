import { shopAllMetadata } from "../country-metadata";
import { products } from "../data";
import { HomeSeoGeoBlock } from "../home-seo-geo";
import { valentineWindowActive } from "../valentine/window";
import { CollectionsClient } from "./collections-client";
import { toCollectionProducts } from "./collection-products";

// Layout de fim de ano até 01/01/2027; Valentine's Day de 02/01 a 14/02/2027: regenera de hora em hora sozinho.
export const revalidate = 3600;
export const metadata = shopAllMetadata("US");

export default function CollectionsPage() {
  const mode = valentineWindowActive() ? "valentine" : "current";
  return <CollectionsClient products={toCollectionProducts(products)} seoFooter={<HomeSeoGeoBlock mode={mode} />} />;
}
