// Temporary verification (removed before merge): one date everywhere.
import assert from "node:assert/strict";
import fs from "node:fs";
import Module, { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const load = createRequire(`${root}/package.json`);
const ts = load("typescript");
for (const ext of [".ts", ".tsx"]) {
  load.extensions[ext] = (mod, filename) => {
    const source = fs.readFileSync(filename, "utf8").replace(/^import "server-only";$/m, "");
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, resolveJsonModule: true }, fileName: filename });
    mod._compile(outputText, filename);
  };
}
const originalLoad = Module._load;
Module._load = function (name, ...args) { if (name === "server-only") return {}; return originalLoad.call(this, name, ...args); };
const stub = (rel, exp) => { const r = load.resolve(`${root}${rel}`); load.cache[r] = { id: r, filename: r, loaded: true, exports: exp }; };
stub("/app/analytics/db.ts", { getAnalyticsSql: () => null, jsonForDatabase: JSON.stringify });

const fit = load(`${root}/app/fit-engine.ts`);
const { findCampaign } = load(`${root}/app/email/campaigns.ts`);
const { renderAmbEmail } = load(`${root}/app/email/template.ts`);
const { buildTrackingView } = load(`${root}/app/tracking-view.ts`);
const { renderAmbTrackingUpdateEmail } = load(`${root}/app/email/tracking-update.ts`);

const now = Date.UTC(2026, 11, 2, 15);
const cases = [
  ["supplier 15d", { minDays: 15, maxDays: 15 }, undefined],
  ["supplier 17d", { minDays: 17, maxDays: 17 }, undefined],
  ["supplier 27d", { minDays: 27, maxDays: 27 }, undefined],
  ["no supplier quote", undefined, undefined],
  ["made to order", { minDays: 15, maxDays: 15 }, "Extended preparation. Please allow approximately 3–15 business days before dispatch. Delivery time is additional."],
];
for (const market of ["US", "CA", "UK", "AU", "NZ"]) {
  for (const [label, sw, prep] of cases) {
    const piece = fit.estimateDeliveryWindow(market, { nowMs: now, supplierWindow: sw, preparationNotice: prep });
    const order = fit.estimateOrderDelivery(market, [{ supplierWindow: sw, preparationNotice: prep }], now);
    assert.equal(order.minDateIso, piece.minDateIso, `${market} ${label} min`);
    assert.equal(order.maxDateIso, piece.maxDateIso, `${market} ${label} max`);
    assert.equal(order.rangeLabel, piece.rangeLabel, `${market} ${label} label`);
    assert.equal(fit.formatDeliveryRange(piece.minDateIso, piece.maxDateIso), piece.rangeLabel);
    if (market === "US") console.log(`${label}: product page "${piece.rangeLabel}" = order "${order.rangeLabel}"`);
  }
}
// Multi-piece order: arrives when the last piece arrives.
const a = fit.estimateDeliveryWindow("US", { nowMs: now, supplierWindow: { minDays: 15, maxDays: 15 } });
const b = fit.estimateDeliveryWindow("US", { nowMs: now, supplierWindow: { minDays: 27, maxDays: 27 } });
const both = fit.estimateOrderDelivery("US", [{ supplierWindow: { minDays: 15, maxDays: 15 } }, { supplierWindow: { minDays: 27, maxDays: 27 } }], now);
assert.equal(both.minDateIso, b.minDateIso); assert.equal(both.maxDateIso, b.maxDateIso);
console.log(`15d + 27d order: ${both.rangeLabel} (pieces ${a.rangeLabel} / ${b.rangeLabel})`);
assert.equal(fit.estimateOrderDelivery("US", [], now), null);
// Cross-month / cross-year label
assert.equal(fit.formatDeliveryRange("2026-12-29", "2027-01-02"), "Dec 29 – Jan 2");
assert.equal(fit.formatDeliveryRange("2026-12-19", "2026-12-23"), "Dec 19 – 23");

// Confirmation email: checkout dates when present, old text otherwise.
const base = { items: [{ name: "Brielle Satin Maxi Dress", quantity: 1, size: "S", unitAmount: 118 }], currency: "USD", total: 118, deliveryMinBusinessDays: 12, deliveryMaxBusinessDays: 18 };
const withDates = renderAmbEmail(findCampaign("order-confirmed"), { orderReference: "T1", orderDetails: { ...base, deliveryRangeLabel: "Dec 19 – 23" } });
assert.match(withDates.html ?? withDates, /Estimated arrival: <strong>Dec 19 – 23<\/strong>/);
assert.doesNotMatch(withDates.html ?? withDates, /12–18 business days/);
const old = renderAmbEmail(findCampaign("order-confirmed"), { orderReference: "T2", orderDetails: base });
assert.match(old.html ?? old, /12–18 business days/);
console.log("email: checkout dates OK, old orders unchanged");

// Tracking: promised window wins; old orders keep the carrier date.
const snap = { session_id: "cs_test_1234567890", fulfillment_status: "SHIPPED", tracking_code: "T", latest_event_key: null, latest_event_desc: null, latest_event_status: null, latest_event_address: null, latest_event_date: null, timeline: [], shipped_at: "2026-12-05T00:00:00Z", delivered_at: null, estimated_delivery_at: "2026-12-30T00:00:00Z", updated_at: "2026-12-06T00:00:00Z" };
const v1 = buildTrackingView({ ...snap, promised_min_date: "2026-12-19", promised_max_date: "2026-12-23" });
assert.equal(v1.estimatedArrivalLabel, "Dec 19 – 23"); assert.equal(v1.estimatedDelivery, null);
const v2 = buildTrackingView(snap);
assert.equal(v2.estimatedArrivalLabel, null); assert.ok(v2.estimatedDelivery);
const v3 = buildTrackingView({ ...snap, fulfillment_status: "DELIVERED", delivered_at: "2026-12-20T00:00:00Z", promised_min_date: "2026-12-19", promised_max_date: "2026-12-23" });
const mail = renderAmbTrackingUpdateEmail({ to: "t@example.com", firstName: "A", market: "US", snapshot: { ...snap, promised_min_date: "2026-12-19", promised_max_date: "2026-12-23" } });
assert.match(mail.html, /Estimated arrival: <strong>Dec 19 – 23<\/strong>/); assert.match(mail.text, /Estimated arrival: Dec 19 – 23/);
assert.doesNotMatch(mail.html, /Estimated delivery: <strong>by/);
console.log("tracking page/email: promised dates OK; delivered phase label:", v3.estimatedArrivalLabel, "; old orders keep carrier date");
console.log("UNITS PASS");
