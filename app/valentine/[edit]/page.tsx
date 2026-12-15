import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { products } from "../../data";
import { discountTiers, US_FREE_SHIPPING_THRESHOLD_USD } from "../../commerce";
import { CollectionsClient } from "../../collections/collections-client";
import { toCollectionProducts } from "../../collections/collection-products";
import { findValentineEdit, valentineEditProducts, valentineEdits } from "../edits";
import { ValentineSeoSection, valentineMarkdownUrl } from "../valentine-seo";
import { ValentinePreviewProvider } from "../../valentine-window/valentine-context";

export const revalidate = 3600;

export function generateStaticParams() {
  return valentineEdits.map((edit) => ({ edit: edit.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ edit: string }> }): Promise<Metadata> {
  const { edit: slug } = await params;
  const edit = findValentineEdit(slug);
  if (!edit) return {};
  return {
    title: `${edit.title} · Valentine's Day`,
    description: edit.subtitle,
    alternates: {
      canonical: `/valentine/${edit.slug}`,
      types: { "text/markdown": valentineMarkdownUrl(edit.slug) },
    },
  };
}

export default async function ValentineEditPage({ params }: { params: Promise<{ edit: string }> }) {
  const { edit: slug } = await params;
  const edit = findValentineEdit(slug);
  if (!edit) notFound();
  const selected = valentineEditProducts(products, edit);
  if (!selected.length) notFound();
  const top = discountTiers.at(-1)!;
  const notice = `Spend & Save on eligible pieces, applied automatically at checkout: ${discountTiers[0].percent}% off $${discountTiers[0].threshold}, up to ${top.percent}% off $${top.threshold}. Free U.S. delivery over $${US_FREE_SHIPPING_THRESHOLD_USD}. 30-day returns.`;

  return (
    <ValentinePreviewProvider persistSession={false}>
      <CollectionsClient
        products={toCollectionProducts(selected)}
        title={edit.title}
        eyebrow={edit.eyebrow}
        subtitle={edit.subtitle}
        notice={notice}
        signup={false}
        seoFooter={<ValentineSeoSection items={selected} edit={edit} />}
      />
    </ValentinePreviewProvider>
  );
}
