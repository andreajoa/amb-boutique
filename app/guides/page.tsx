import { guidesIndexMetadata } from "../country-metadata";
import { renderGuidesIndexPage } from "./guides-index-page";

export const revalidate = 3600;
export const metadata = guidesIndexMetadata("US");

export default function GuidesIndex() {
  return renderGuidesIndexPage("US");
}
