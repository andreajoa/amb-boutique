import { categoryPages, products } from "../data";
import { productPrice } from "../product-pricing";
import { SITE_URL } from "../site";

export const revalidate = 3600;

// Catálogo completo em texto para buscadores de IA. Só peças em estoque, preço de vitrine em USD.
export function GET() {
  const live = products.filter((product) => typeof product.stock === "number" && product.stock > 0 && product.images?.length);
  const sections = categoryPages
    .filter((page) => !page.subcategory)
    .map((page) => {
      const items = live.filter((product) => product.category === page.name);
      if (!items.length) return "";
      const lines = items.map((product) => {
        const facts = [
          `${productPrice(product).toFixed(2)} USD`,
          product.colorNames?.length ? product.colorNames.slice(0, 3).join("/") : "",
          product.sizes?.length ? `sizes ${product.sizes.slice(0, 1)[0]}–${product.sizes.at(-1)}` : "",
          product.materials ? product.materials.replace(/\s+/g, " ").slice(0, 90) : "",
        ].filter(Boolean).join("; ");
        return `- [${product.name}](${SITE_URL}/products/${product.slug}): ${facts}`;
      });
      return `## ${page.title} (${items.length})\n${lines.join("\n")}`;
    })
    .filter(Boolean)
    .join("\n\n");

  const text = `# AMB BOUTIQUE — full catalogue\n\n> In-stock women’s fashion at ${SITE_URL}, delivered to the US, Canada, UK, Australia and New Zealand. Prices shown in USD; checkout also accepts CAD, GBP, AUD and NZD. Summary and policies: ${SITE_URL}/llms.txt\n\n${sections}\n`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
