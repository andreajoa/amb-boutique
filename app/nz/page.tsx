import { homeMetadata } from "../country-metadata";
import { renderHomePage } from "../home-page";

export const revalidate = 600;
export const metadata = homeMetadata("NZ");

export default function NewZealandHome() {
  return renderHomePage("NZ");
}
