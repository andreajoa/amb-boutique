import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module, { createRequire } from "node:module";

const load = createRequire(import.meta.url);
load.extensions[".ts"] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      resolveJsonModule: true,
    },
    fileName: filename,
  });
  module._compile(outputText, filename);
};
const original = Module._load;
Module._load = function (name, ...args) {
  return name === "server-only" ? {} : original.call(this, name, ...args);
};

const { products } = load("../app/data.ts");
const { arrivalRank } = load("../app/storefront-products.ts");
const { holidayWindowActive, HOLIDAY_WINDOW_END } = load("../app/holiday/window.ts");
const {
  VALENTINE_AUTO_SCHEDULE_ENABLED,
  VALENTINE_WINDOW_START,
  VALENTINE_WINDOW_END,
  VALENTINE_US_ORDER_CUTOFF_END,
  valentineScheduleInWindow,
  valentineWindowActive,
  valentineDeliveryOpen,
} = load("../app/valentine/window.ts");
const {
  HOLIDAY_HOMEPAGE_FEATURED_DRESSES,
  valentineEdits,
  valentineEditProducts,
  allValentineProducts,
  valentineEligible,
} = load("../app/valentine/edits.ts");
const { protectMargin, bestNonStackingDiscount } = load("../app/profitability.ts");
const {
  getDiscountState,
  getShippingQuotes,
  formatMarketPrice,
  FIRST_ORDER_CODE,
  US_FREE_SHIPPING_THRESHOLD_USD,
} = load("../app/commerce.ts");
const { estimateDeliveryWindow } = load("../app/fit-engine.ts");

const ny = (s, h = 12) => Date.parse(`${s}T${String(h).padStart(2, "0")}:00:00-05:00`);

// 1. Stand-by automático ATIVADO: hoje (dezembro/2026) continua Holiday até 01/01/2027 23:59:59 NY,
//    entra automaticamente em Valentine's Day em 02/01/2027 00:00:00 NY e volta ao AMB normal em 15/02/2027 00:00:00 NY
assert.equal(VALENTINE_AUTO_SCHEDULE_ENABLED, true, "Valentine auto-schedule must be enabled for Jan 2, 2027 stand-by");
assert.equal(VALENTINE_WINDOW_START, HOLIDAY_WINDOW_END, "Valentine starts the exact instant Holiday ends");

assert.equal(holidayWindowActive(ny("2026-12-15")), true);
assert.equal(valentineWindowActive(ny("2026-12-15")), false);
assert.equal(holidayWindowActive(ny("2027-01-01", 23)), true);
assert.equal(valentineWindowActive(ny("2027-01-01", 23)), false);

assert.equal(holidayWindowActive(ny("2027-01-02", 0)), false);
assert.equal(valentineScheduleInWindow(ny("2027-01-02", 0)), true);
assert.equal(valentineWindowActive(ny("2027-01-02", 0)), true, "Enters Valentine automatically at 00:00 Jan 2, 2027 NY");
assert.equal(valentineWindowActive(ny("2027-01-15", 14)), true);
assert.equal(valentineWindowActive(ny("2027-02-14", 23)), true, "Stays on through Feb 14 23:00 NY");

assert.equal(valentineWindowActive(ny("2027-02-15", 0)), false, "Returns to normal AMB Boutique at 00:00 Feb 15 NY");
assert.equal(holidayWindowActive(ny("2027-02-15", 0)), false);

// Prazo de entrega física nos EUA para 14/02 (até 19/01 23:59 NY) -> vira recomendação de e-gift card em 20/01 00:00 NY
assert.ok(VALENTINE_US_ORDER_CUTOFF_END > VALENTINE_WINDOW_START && VALENTINE_US_ORDER_CUTOFF_END < VALENTINE_WINDOW_END);
assert.equal(valentineDeliveryOpen(ny("2027-01-19", 23)), true);
assert.equal(valentineDeliveryOpen(ny("2027-01-20", 0)), false);

// 2. Descontos, ofertas, frete, moedas e prazos funcionando automaticamente em 02/01/2027
const jan2 = ny("2027-01-02", 10);
assert.equal(getDiscountState(85, jan2).percent, 0);
assert.equal(getDiscountState(100, jan2).percent, 5);
assert.equal(getDiscountState(200, jan2).percent, 10);
assert.equal(getDiscountState(300, jan2).percent, 15);
assert.equal(getDiscountState(400, jan2).percent, 20);
assert.equal(getDiscountState(500, jan2).percent, 25);
assert.equal(getDiscountState(500, jan2).blackFriday, false);

assert.deepEqual(bestNonStackingDiscount(5, FIRST_ORDER_CODE), { percent: 10, source: "first-order" });
assert.deepEqual(bestNonStackingDiscount(15, FIRST_ORDER_CODE), { percent: 15, source: "cart-reward" });

const freeUsQuote = getShippingQuotes("US", US_FREE_SHIPPING_THRESHOLD_USD + 10, 20, jan2)[0];
const paidUsQuote = getShippingQuotes("US", 65, 14, jan2)[0];
assert.equal(freeUsQuote.amountUsd, 0);
assert.equal(paidUsQuote.amountUsd, 9.95);
for (const market of ["US", "CA", "UK", "AU", "NZ"]) {
  assert.ok(formatMarketPrice(128, market).length >= 4, `Currency formatting failed for ${market}`);
  assert.ok(getShippingQuotes(market, 140, 20, jan2).length >= 1, `Missing shipping quote for ${market}`);
}

const earlyOrderDelivery = estimateDeliveryWindow("US", { nowMs: ny("2027-01-05"), eventDateIso: "2027-02-14" });
const lastMinuteDelivery = estimateDeliveryWindow("US", { nowMs: ny("2027-02-11"), eventDateIso: "2027-02-14" });
assert.equal(earlyOrderDelivery.eventStatus, "on-time");
assert.equal(lastMinuteDelivery.eventStatus, "too-soon");

// 3. Quadros da caminhada natural na rolagem existem em public/valentine (4 fases × 3 moods)
for (const moodKey of ["crimson", "blush", "burgundy"]) {
  for (const suffix of ["", "-step1", "-step2", "-arrive"]) {
    const file = new URL(`../public/valentine/look-${moodKey}${suffix}.webp`, import.meta.url);
    assert.ok(fs.existsSync(file), `Missing walk cutout asset: ${file.pathname}`);
  }
}

// 3. Os novos looks de outono/inverno recém-adicionados em New In existem, têm estoque/margem 25% e NÃO repetem a HolidayHome
const featuredNewInSlugs = [
  "double-breasted-blazer-midi-dress-red",
  "v-neck-gathered-sleeve-sweater-midi-dress-pink",
  "veradis-belted-ribbed-turtleneck-dress-wine",
  "off-shoulder-lace-hem-sweater-dress-black",
  "belted-faux-leather-shirt-coat-burgundy",
  "twinbird-quilted-chain-bag-pink",
  "winged-top-handle-tote-burgundy",
  "lanyi-structured-three-compartment-satchel-big-red",
];
for (const slug of featuredNewInSlugs) {
  const found = products.find((p) => p.slug === slug);
  assert.ok(found, `Missing featured New In product: ${slug}`);
  assert.ok(valentineEligible(found), `Featured New In product not eligible: ${slug}`);
  assert.ok(!HOLIDAY_HOMEPAGE_FEATURED_DRESSES.has(slug), `Featured product overlaps HolidayHome: ${slug}`);
  assert.ok(arrivalRank(slug) >= 1640, `Expected recent New In arrival rank for ${slug}, got ${arrivalRank(slug)}`);
}

// 4. Todas as coleções Valentine usam produtos reais em estoque, sem os vestidos da HolidayHome, ordenados por New In
const all = allValentineProducts(products);
assert.ok(all.length >= 30, `Poucos produtos na vitrine Valentine (${all.length})`);
for (const p of all) {
  assert.ok(!HOLIDAY_HOMEPAGE_FEATURED_DRESSES.has(p.slug), `Overlap dress leaked into Valentine showcase: ${p.slug}`);
}
for (const edit of valentineEdits) {
  const list = valentineEditProducts(products, edit);
  assert.ok(list.length >= 6, `${edit.slug}: poucos produtos (${list.length})`);
  for (let i = 1; i < list.length; i++) {
    assert.ok(
      arrivalRank(list[i - 1].slug) >= arrivalRank(list[i].slug),
      `${edit.slug}: fora da ordem New In (${list[i - 1].slug} < ${list[i].slug})`,
    );
  }
  for (const p of list) {
    assert.ok(valentineEligible(p), `${edit.slug}: inelegível ${p.slug}`);
    assert.equal(protectMargin(p, 25).approvedPercent, 25, `${edit.slug}: margem < 25% em ${p.slug}`);
  }
}

console.log("valentine season + new-in winter looks ok");
