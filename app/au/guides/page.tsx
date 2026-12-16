import { guidesIndexMetadata } from "../../country-metadata";
import { renderGuidesIndexPage } from "../../guides/guides-index-page";

export const revalidate = 3600;
export const metadata = guidesIndexMetadata("AU");

export default function AustraliaGuidesIndex() {
  return renderGuidesIndexPage("AU");
}
