import type { Metadata } from "next";
import { productMetadata, renderProductPage, type ProductPageProps } from "../../../products/[slug]/product-page";

// Sem generateStaticParams: as 1.518 peças × 4 países são geradas sob demanda e guardadas (ISR).
export const revalidate = 600;

export async function generateMetadata(props: Pick<ProductPageProps, "params">): Promise<Metadata> {
  return productMetadata(props, "AU");
}

export default async function CountryProductPage(props: ProductPageProps) {
  return renderProductPage(props, "AU");
}
