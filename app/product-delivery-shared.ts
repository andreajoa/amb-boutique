import { deliveryWindows, isMarketCode, marketCodes, type MarketCode } from "./commerce";

export type SupplierDeliveryWindow = {
  minDays: number;
  maxDays: number;
  source?: "manual" | "supplier-quote";
  usWarehouse?: boolean;
};

export type ProductDeliveryWindows = Partial<Record<MarketCode, SupplierDeliveryWindow>>;
export type DeliveryWindowsMap = Record<string, ProductDeliveryWindows>;

// No extra processing buffer: customer dates are the supplier transit estimate (+ safety margin) counted from today.
// (The 5-day payout buffer from #112 was removed on Dec 2, 2026 at the owner's request.)
export const ORDER_PROCESSING_BUFFER_DAYS = 0;

export type ResolvedCustomerDeliveryWindow = {
  transitMin: number;
  transitMax: number;
  prepMin: number;
  prepMax: number;
  totalMinDays: number;
  totalMaxDays: number;
  unit: "calendar" | "business";
  isSupplierLinked: boolean;
  isFast: boolean;
  shipsFromUs: boolean;
  windowLabel: string;
};

function clampInt(value: unknown, min: number, max: number): number | null {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  const rounded = Math.round(num);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

export function sanitizeDeliveryWindow(value: unknown): SupplierDeliveryWindow | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const usWarehouse = record.usWarehouse === true;
  const minDays = clampInt(record.minDays, 1, 60);
  const maxDays = clampInt(record.maxDays ?? record.minDays, 1, 60);
  if (!minDays || !maxDays) {
    if (usWarehouse) {
      return { minDays: 0, maxDays: 0, source: "supplier-quote", usWarehouse: true };
    }
    return null;
  }

  const low = Math.min(minDays, maxDays);
  const high = Math.max(minDays, maxDays);
  const source = record.source === "manual" ? "manual" : "supplier-quote";
  return { minDays: low, maxDays: high, source, ...(usWarehouse ? { usWarehouse: true } : {}) };
}

/**
 * Strips any unexpected fields so only sanitized slug -> market -> { minDays, maxDays, usWarehouse? } ever crosses API boundaries.
 */
export function sanitizeDeliveryWindowsMap(input: unknown): DeliveryWindowsMap {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const result: DeliveryWindowsMap = {};

  for (const [rawSlug, rawMarkets] of Object.entries(input as Record<string, unknown>)) {
    const slug = rawSlug.trim().toLowerCase();
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) continue;
    if (!rawMarkets || typeof rawMarkets !== "object" || Array.isArray(rawMarkets)) continue;

    const marketsObj = rawMarkets as Record<string, unknown>;
    const topShipsFromUs = marketsObj.shipsFromUs === true;
    const candidateMarkets =
      marketsObj.markets && typeof marketsObj.markets === "object" && !Array.isArray(marketsObj.markets)
        ? (marketsObj.markets as Record<string, unknown>)
        : marketsObj;

    const cleanMarkets: ProductDeliveryWindows = {};
    for (const [rawMarket, rawWindow] of Object.entries(candidateMarkets)) {
      const market = rawMarket.trim().toUpperCase() === "GB" ? "UK" : rawMarket.trim().toUpperCase();
      if (!isMarketCode(market)) continue;
      const clean = sanitizeDeliveryWindow(rawWindow);
      if (clean) cleanMarkets[market] = clean;
    }

    if (topShipsFromUs) {
      if (cleanMarkets.US) {
        cleanMarkets.US = { ...cleanMarkets.US, usWarehouse: true };
      } else {
        cleanMarkets.US = { minDays: 0, maxDays: 0, source: "supplier-quote", usWarehouse: true };
      }
    }

    if (Object.keys(cleanMarkets).length > 0) {
      result[slug] = cleanMarkets;
    }
  }

  return result;
}

export function isUsWarehouseProduct(windows?: ProductDeliveryWindows | null): boolean {
  return Boolean(windows?.US?.usWarehouse);
}

/**
 * Shows a linked supplier's transit estimate (calendar days) as an arrival range that ENDS on the
 * supplier's date. Since Dec 2, 2026 (owner's request) the 2–4 extra days are no longer added after the
 * supplier date: payouts arrive the next day, so the order is paid and dispatched right away. A single
 * supplier figure becomes a range ending on it (17 days -> 13–17), never one bare date.
 * Falls back transparently to AMB's market business-day table when unlinked.
 */
export function resolveCustomerDeliveryWindow(
  market: MarketCode,
  supplierWindow?: SupplierDeliveryWindow | null,
): ResolvedCustomerDeliveryWindow {
  const clean = sanitizeDeliveryWindow(supplierWindow);
  const shipsFromUs = Boolean(market === "US" && clean?.usWarehouse);
  if (clean && clean.minDays >= 1 && clean.maxDays >= 1) {
    const quotedMax = Math.min(55, Math.max(clean.maxDays, clean.minDays));
    const quotedMin = Math.min(45, clean.minDays);
    const rangeLead = quotedMax <= 7 ? 2 : quotedMax <= 15 ? 3 : 4;
    const transitMin = quotedMin < quotedMax ? Math.max(1, quotedMin) : Math.max(1, quotedMax - rangeLead);
    const transitMax = Math.max(quotedMax, transitMin + 1);
    const prepMin = ORDER_PROCESSING_BUFFER_DAYS;
    const prepMax = ORDER_PROCESSING_BUFFER_DAYS;
    const totalMinDays = prepMin + transitMin;
    const totalMaxDays = prepMax + transitMax;
    const isFast = totalMaxDays <= 15;

    return {
      transitMin,
      transitMax,
      prepMin,
      prepMax,
      totalMinDays,
      totalMaxDays,
      unit: "calendar",
      isSupplierLinked: true,
      isFast,
      shipsFromUs,
      windowLabel: `${totalMinDays}–${totalMaxDays} days`,
    };
  }

  const fallback = deliveryWindows[market] || deliveryWindows.US;
  return {
    transitMin: fallback.min,
    transitMax: fallback.max,
    prepMin: ORDER_PROCESSING_BUFFER_DAYS,
    prepMax: ORDER_PROCESSING_BUFFER_DAYS,
    totalMinDays: ORDER_PROCESSING_BUFFER_DAYS + fallback.min,
    totalMaxDays: ORDER_PROCESSING_BUFFER_DAYS + fallback.max,
    unit: "business",
    isSupplierLinked: false,
    isFast: false,
    shipsFromUs,
    windowLabel: `${fallback.min}–${fallback.max} business days`,
  };
}

export function mergeDeliveryWindowsMaps(
  base: DeliveryWindowsMap,
  override: DeliveryWindowsMap,
): DeliveryWindowsMap {
  const merged: DeliveryWindowsMap = {};
  const slugs = new Set([...Object.keys(base), ...Object.keys(override)]);
  for (const slug of slugs) {
    const baseMarkets = base[slug] || {};
    const overrideMarkets = override[slug] || {};
    const combined: ProductDeliveryWindows = {};
    for (const market of marketCodes) {
      const chosen = overrideMarkets[market] || baseMarkets[market];
      if (chosen) combined[market] = chosen;
    }
    if (Object.keys(combined).length > 0) {
      merged[slug] = combined;
    }
  }
  return merged;
}
