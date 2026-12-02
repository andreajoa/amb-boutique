import { estimateDeliveryWindow } from "../app/fit-engine";
const now = Date.UTC(2026, 11, 2, 15);
for (const [label, sw] of [["supplier 17d", { minDays: 17, maxDays: 17 }], ["supplier 12-14d", { minDays: 12, maxDays: 14 }], ["supplier 27d", { minDays: 27, maxDays: 27 }], ["no supplier quote", null]] as const) {
  const e = estimateDeliveryWindow("US", { nowMs: now, supplierWindow: sw as any });
  console.log(`${label}: ${e.windowLabel} | ${e.rangeLabel} | prep ${e.prepMinDays} | fast ${e.isFast}`);
}
