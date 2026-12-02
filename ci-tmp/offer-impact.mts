// Quantos produtos à venda recebem o cupom de 10% e as faixas do carrinho, antes e depois.
import { products } from "../app/data.ts";
import { landedCost, protectMargin } from "../app/profitability.ts";

const sellable = products.filter((p) => p.price > 0 && (p.stock ?? 1) > 0);
const withCost = sellable.filter((p) => landedCost(p) !== null);
const withMultiplier = withCost.filter((p) => p.minimumCostMultiplier === 3);

// Regra antiga: piso = máx(margem 30%, custo × 3).
function oldApproved(p: (typeof products)[number], requested: number) {
  const cost = landedCost(p)!;
  const margin = Math.max(0, Math.min(70, p.minimumMarginPercent ?? 30)) / 100;
  const marginFloor = (cost + 0.3) / (1 - 0.029 - margin);
  const costFloor = p.minimumCostMultiplier ? cost * p.minimumCostMultiplier : 0;
  const max = Math.max(0, Math.min(25, (1 - Math.max(marginFloor, costFloor) / p.price) * 100));
  return Math.min(requested, Math.floor(max * 100) / 100);
}

const count = (fn: (p: (typeof products)[number]) => boolean) => withCost.filter(fn).length;
console.log(JSON.stringify({
  sellable: sellable.length,
  withProvenCost: withCost.length,
  withoutProvenCost_noOffers: sellable.length - withCost.length,
  with3xSaleFloor: withMultiplier.length,
  welcome10_full_before: count((p) => oldApproved(p, 10) >= 10),
  welcome10_full_after: count((p) => protectMargin(p, 10).approvedPercent >= 10),
  tier25_full_before: count((p) => oldApproved(p, 25) >= 25),
  tier25_full_after: count((p) => protectMargin(p, 25).approvedPercent >= 25),
  under1pct_before: count((p) => oldApproved(p, 10) < 1),
  under1pct_after: count((p) => protectMargin(p, 10).approvedPercent < 1),
  worstMarginAt25_after: Math.min(...withCost.map((p) => protectMargin(p, 25).marginPercent ?? 100)).toFixed(1) + "%",
}, null, 2));
const auralie = products.find((p) => p.slug === "auralie-open-back-sequin-mini-dress-smoked-bronze")!;
console.log("auralie welcome:", oldApproved(auralie, 10), "->", protectMargin(auralie, 10).approvedPercent, "% ; margin after", protectMargin(auralie, 10).marginPercent?.toFixed(1));
