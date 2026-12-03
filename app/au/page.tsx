import { homeMetadata } from "../country-metadata";

// Loja AU: mesma vitrine, preço em moeda local (a moeda vem do endereço, ver market-path.ts).
export { default } from "../page";
export const revalidate = 600;
export const metadata = homeMetadata("AU");
