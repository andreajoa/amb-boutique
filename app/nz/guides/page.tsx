import { guidesIndexMetadata } from "../../country-metadata";
import { renderGuidesIndexPage } from "../../guides/guides-index-page";

export const revalidate = 3600;
export const metadata = guidesIndexMetadata("NZ");

export default function NewZealandGuidesIndex() {
  return renderGuidesIndexPage("NZ");
}
