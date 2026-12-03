import { shopAllMetadata } from "../country-metadata";
import { products } from "../data";
import { CollectionsClient } from "./collections-client";
import { toCollectionProducts } from "./collection-products";

// Layout de fim de ano até 01/01/2027: regenera de hora em hora para a troca de layout acontecer sozinha.
export const revalidate = 3600;
export const metadata = shopAllMetadata("US");

export default function CollectionsPage() {
  return <CollectionsClient products={toCollectionProducts(products)}/>;
}
