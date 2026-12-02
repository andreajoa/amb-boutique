import assert from "node:assert/strict";
import fs from "node:fs";
import Module, { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const load = createRequire(`${root}/package.json`);
const ts = load("typescript");
for (const ext of [".ts", ".tsx"]) load.extensions[ext] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8").replace(/^import "server-only";$/m, ""), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, resolveJsonModule: true }, fileName: filename }).outputText, filename);
const o = Module._load; Module._load = function (n, ...a) { if (n === "server-only") return {}; return o.call(this, n, ...a); };
const fit = load(`${root}/app/fit-engine.ts`);
const now = Date.UTC(2026, 11, 2, 15);
for (const [label, sw] of [["supplier 17d (Dorella)", { minDays: 17, maxDays: 17 }], ["US warehouse 10d", { minDays: 10, maxDays: 10, usWarehouse: true }], ["US warehouse 2-8d", { minDays: 2, maxDays: 8, usWarehouse: true }], ["US warehouse 7-13d", { minDays: 7, maxDays: 13, usWarehouse: true }], ["supplier 27d", { minDays: 27, maxDays: 27 }], ["no supplier quote", null]]) {
  const e = fit.estimateDeliveryWindow("US", { nowMs: now, supplierWindow: sw });
  const order = fit.estimateOrderDelivery("US", [{ supplierWindow: sw }], now);
  assert.equal(order.rangeLabel, e.rangeLabel);
  console.log(`${label}: ${e.windowLabel} | arrival ${e.rangeLabel} | fast ${e.isFast}`);
}
for (const sw of [{minDays:1,maxDays:1},{minDays:2,maxDays:2},{minDays:17,maxDays:17},{minDays:10,maxDays:10,usWarehouse:true}]) { const e = fit.estimateDeliveryWindow("US", { nowMs: now, supplierWindow: sw }); assert.ok(e.rangeLabel.includes("–"), "range " + e.rangeLabel); assert.ok(e.windowLabel.includes("–")); }
assert.equal(fit.formatDeliveryRange("2026-12-29", "2027-01-02"), "Dec 29 – Jan 2");
console.log("SAMPLE PASS");
