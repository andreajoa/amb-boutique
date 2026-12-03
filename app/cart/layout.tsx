import type { Metadata } from "next";

// Sacola é pessoal: fora do Google (o robots.txt já não deixa rastrear).
export const metadata: Metadata = { title: "Your Bag", robots: { index: false, follow: true } };

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
