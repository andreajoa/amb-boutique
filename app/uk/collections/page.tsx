import { shopAllMetadata } from "../../country-metadata";

export { default } from "../../collections/page";
export const revalidate = 3600;
export const metadata = shopAllMetadata("UK");
