import { products } from "../../../data";
import { getProductDeliveryWindows } from "../../../product-delivery";
import { currentProductSlug } from "../../../product-slug-aliases";
import { renderProductMarkdown } from "../../shared";

export const revalidate = 3600;

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cleanSlug = currentProductSlug(slug.replace(/\.md$/i, ""));
  const product = products.find((item) => item.slug === cleanSlug);

  if (!product) {
    return new Response("Product not found.\n", {
      status: 404,
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }

  const deliveryWindows = await getProductDeliveryWindows(product.slug);
  const markdown = renderProductMarkdown(product, deliveryWindows);

  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
