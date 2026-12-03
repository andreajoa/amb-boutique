import type { Metadata } from "next";

// Lista pessoal de peças salvas: não é página de busca (o Google indexava /saved com a descrição da home).
export const metadata: Metadata = { title: "Saved Pieces", robots: { index: false, follow: true }, alternates: { canonical: "/saved" } };

export default function SavedLayout({ children }: { children: React.ReactNode }) {
  return children;
}
