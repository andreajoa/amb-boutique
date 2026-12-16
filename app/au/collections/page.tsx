import { shopAllMetadata } from "../../country-metadata";
import { renderShopAllPage } from "../../collections/shop-all-page";

export const revalidate = 3600;
export const metadata = shopAllMetadata("AU");

export default function AustraliaCollectionsPage() {
  return renderShopAllPage("AU");
}
