import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { products } from "../../data";
import { CollectionsClient } from "../../collections/collections-client";
import { toCollectionProducts } from "../../collections/collection-products";
import { findHolidayEdit, holidayEditProducts, holidayEdits } from "../edits";
import { discountTiers } from "../../commerce";

export const revalidate = 3600;

export function generateStaticParams() {
  return holidayEdits.map((edit) => ({ edit: edit.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ edit: string }> }): Promise<Metadata> {
  const { edit: slug } = await params;
  const edit = findHolidayEdit(slug);
  if (!edit) return {};
  return { title: edit.title, description: edit.subtitle, alternates: { canonical: `/holiday/${edit.slug}` } };
}

export default async function HolidayEditPage({ params }: { params: Promise<{ edit: string }> }) {
  const { edit: slug } = await params;
  const edit = findHolidayEdit(slug);
  if (!edit) notFound();
  const selected = holidayEditProducts(products, edit);
  if (!selected.length) notFound();
  const top = discountTiers.at(-1)!;
  const notice = `Spend & Save on eligible pieces, applied automatically at checkout: ${discountTiers[0].percent}% off $${discountTiers[0].threshold}, up to ${top.percent}% off $${top.threshold}. Free US delivery over $99. 30-day returns.`;
  return <CollectionsClient products={toCollectionProducts(selected)} title={edit.title} eyebrow={edit.eyebrow} subtitle={edit.subtitle} notice={notice} signup={false} />;
}
