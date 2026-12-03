import type { Metadata } from "next";
import { collectionMetadata, collectionStaticParams, renderCollectionPage } from "./collection-page";

// Layout de fim de ano até 01/01/2027: regenera de hora em hora para a troca de layout acontecer sozinha.
export const revalidate = 3600;

type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return collectionStaticParams();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return collectionMetadata(props, "US");
}

export default async function CategoryPage(props: Props) {
  return renderCollectionPage(props, "US");
}
