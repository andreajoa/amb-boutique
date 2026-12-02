// Temporary browser check (removed before merge): product page = bag = cart = Stripe checkout request.
import { chromium } from "playwright";
import fs from "node:fs";

const B = "http://localhost:3100";
const LINKED = "arlena-cutout-halter-maxi-dress-red";            // has a supplier window in the seed
const UNLINKED = "auralie-open-back-sequin-mini-dress-smoked-bronze"; // regional fallback
const LOG = "/tmp/stripe-sessions.log";
let failed = false;
const fail = (m) => { console.log("FAIL", m); failed = true; };
const DATE = /estimated arrival:?\s*([A-Z][a-z]{2} \d{1,2} – (?:[A-Z][a-z]{2} )?\d{1,2})/i;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

async function productDate(slug) {
  await page.goto(`${B}/products/${slug}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const m = (await page.locator("main").innerText()).match(DATE);
  if (!m) { fail(`no date on product page ${slug}`); return ""; }
  return m[1];
}
async function addToBag() {
  await page.locator('[aria-label="Choose a size"] button:not([disabled])').first().click();
  await page.getByRole("button", { name: /^Add to bag$/ }).first().click();
  await page.waitForTimeout(1000);
}
async function arrivalOn(path) {
  if (path) await page.goto(B + path, { waitUntil: "networkidle" });
  const el = page.locator("[data-cart-arrival]").first();
  await el.waitFor({ timeout: 15000 }).catch(() => undefined);
  if (!(await el.count())) return "";
  return ((await el.innerText()).match(/Estimated arrival\s+(.+)$/) || [])[1]?.trim() || "";
}
async function checkoutRequest() {
  const before = fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8").split("\n").filter(Boolean).length : 0;
  await page.getByRole("button", { name: /secure checkout/i }).first().click();
  for (let i = 0; i < 40; i++) {
    const lines = fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8").split("\n").filter(Boolean) : [];
    if (lines.length > before) return new URLSearchParams(lines.at(-1));
    await page.waitForTimeout(250);
  }
  fail("checkout did not reach Stripe");
  return new URLSearchParams();
}

// 1) One supplier-linked piece
const dateA = await productDate(LINKED);
console.log(`product page (${LINKED}): ${dateA}`);
await addToBag();
const drawerA = await arrivalOn("");
console.log("bag drawer:", drawerA);
const cartA = await arrivalOn("/cart");
console.log("cart page:", cartA);
const reqA = await checkoutRequest();
const nameA = reqA.get("shipping_options[0][shipping_rate_data][display_name]");
const msgA = reqA.get("custom_text[shipping_address][message]");
console.log("stripe shipping option:", nameA);
console.log("stripe address message:", msgA);
console.log("stripe metadata:", reqA.get("metadata[delivery_min_date]"), reqA.get("metadata[delivery_max_date]"));
console.log("stripe delivery_estimate sent:", reqA.has("shipping_options[0][shipping_rate_data][delivery_estimate][minimum][value]"));
if (!dateA) fail("product date missing");
if (drawerA !== dateA) fail(`bag drawer "${drawerA}" != product "${dateA}"`);
if (cartA !== dateA) fail(`cart "${cartA}" != product "${dateA}"`);
if (!nameA?.endsWith(`Estimated arrival ${dateA}`)) fail(`stripe option "${nameA}" != product "${dateA}"`);
if (!msgA?.includes(dateA)) fail("stripe message date differs");

// 2) Add a fallback piece: bag and checkout follow the piece that arrives last, identically.
const dateB = await productDate(UNLINKED);
console.log(`product page (${UNLINKED}): ${dateB}`);
await addToBag();
const cartAB = await arrivalOn("/cart");
const reqAB = await checkoutRequest();
const nameAB = reqAB.get("shipping_options[0][shipping_rate_data][display_name]");
console.log("cart with both:", cartAB, "| stripe:", nameAB);
if (!cartAB || !nameAB?.endsWith(`Estimated arrival ${cartAB}`)) fail("two-piece cart and checkout differ");
if (![dateA, dateB].includes(cartAB) && !cartAB.includes("–")) fail("two-piece label malformed");

console.log("page errors before checkout pages:", errors.filter((e) => !/stripe/i.test(e)));
await browser.close();
if (failed) process.exit(1);
console.log("E2E PASS");
