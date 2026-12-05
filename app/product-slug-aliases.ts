import { redirects } from "../imports/catalog-renamed-20261205.json";

const renamedProductSlugs: Record<string, string> = redirects;

// Slug antigo → slug atual: carrinhos salvos, pedidos e links antigos continuam achando o produto
// depois de uma renomeação (ex.: Renova → Rivelle em 05/12/2026). Páginas antigas recebem 301 no next.config.ts.
export function currentProductSlug(slug: string): string;
export function currentProductSlug(slug: string | undefined): string | undefined;
export function currentProductSlug(slug: string | undefined) {
  if (!slug) return slug;
  return renamedProductSlugs[slug] ?? slug;
}
