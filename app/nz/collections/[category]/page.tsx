import type { Metadata } from "next";
import { collectionMetadata, collectionStaticParams, renderCollectionPage } from "../../../collections/[category]/collection-page";

export const revalidate = 3600;
type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return collectionStaticParams();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return collectionMetadata(props, "NZ");
}

export default async function CountryCategoryPage(props: Props) {
  return renderCollectionPage(props, "NZ");
}
