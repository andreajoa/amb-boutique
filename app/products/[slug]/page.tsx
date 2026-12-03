import type { Metadata } from "next";
import { productMetadata, productStaticParams, renderProductPage, type ProductPageProps } from "./product-page";

// 10 min: a página de fim de ano troca sozinha pela atual em 02/01/2027 sem novo deploy.
export const revalidate = 600;

export function generateStaticParams() {
  return productStaticParams();
}

export async function generateMetadata(props: Pick<ProductPageProps, "params">): Promise<Metadata> {
  return productMetadata(props, "US");
}

export default async function ProductPage(props: ProductPageProps) {
  return renderProductPage(props, "US");
}
