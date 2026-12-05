import type { Product } from "./data";

const VIEW_NAMES: Record<string, string> = { front: "front view", back: "back view", left: "side view", right: "side view", side: "side view", detail: "detail view", inside: "inside view", interior: "inside view" };

/** Alt descritivo para o Google Imagens: nome + cor + vista (front/back/side/inside), lida do nome do arquivo. */
export function productImageAlt(product: Pick<Product, "name" | "colorNames">, image: string | undefined, index: number) {
  const file = (image || "").split("/").pop()?.split(".")[0]?.toLowerCase() || "";
  const key = Object.keys(VIEW_NAMES).find((name) => file === name || file.startsWith(`${name}-`));
  const view = key ? VIEW_NAMES[key] : `view ${index + 1}`;
  const color = product.colorNames?.[0];
  const withColor = color && !product.name.toLowerCase().includes(color.toLowerCase()) ? `${product.name} in ${color}` : product.name;
  return `${withColor}, ${view}`;
}
