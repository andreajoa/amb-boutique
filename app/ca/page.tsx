import { homeMetadata } from "../country-metadata";
import { renderHomePage } from "../home-page";

export const revalidate = 600;
export const metadata = homeMetadata("CA");

export default function CanadaHome() {
  return renderHomePage("CA");
}
