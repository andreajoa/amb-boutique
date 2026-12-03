import { guidesIndexMetadata } from "../../country-metadata";

export { default } from "../../guides/page";
export const revalidate = 3600;
export const metadata = guidesIndexMetadata("NZ");
