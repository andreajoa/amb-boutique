import { shopAllMetadata } from "../country-metadata";
import { renderShopAllPage } from "./shop-all-page";

export const revalidate = 3600;
export const metadata = shopAllMetadata("US");

export default function CollectionsPage() {
  return renderShopAllPage("US");
}
