import { getStoreCatalog } from "../../store-catalog";

export const runtime = "nodejs";

let body: string | null = null;

// Catálogo da loja para o navegador (carrinho, busca, favoritos, recomendações).
// Antes ia dentro do HTML de toda página (~950 KB); agora chega depois que a página já apareceu.
export async function GET() {
  body ??= JSON.stringify(getStoreCatalog());
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=86400",
    },
  });
}
