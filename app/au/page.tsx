import { homeMetadata } from "../country-metadata";
import { renderHomePage } from "../home-page";

export const revalidate = 600;
export const metadata = homeMetadata("AU");

export default function AustraliaHome() {
  return renderHomePage("AU");
}
