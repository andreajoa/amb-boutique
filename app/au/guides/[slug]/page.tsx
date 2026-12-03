import type { Metadata } from "next";
import { guideMetadata, guideStaticParams, renderGuidePage } from "../../../guides/[slug]/guide-page";

export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return guideStaticParams();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return guideMetadata(props, "AU");
}

export default async function CountryGuidePage(props: Props) {
  return renderGuidePage(props, "AU");
}
