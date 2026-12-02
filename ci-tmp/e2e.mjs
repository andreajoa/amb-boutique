import { chromium } from "playwright";

const B = "http://localhost:3100";
const LIVE = "https://www.ambboutique.online";
const fail = (m) => { console.log("FAIL", m); process.exitCode = 1; };
const productLinks = (html) => [...new Set([...html.matchAll(/href="(\/products\/[^"?#]+)/g)].map((m) => m[1]))].sort().join("\n");

// 1) HTML mais leve e mesmos links de produto que o site atual
for (const path of ["/", "/collections/dresses", "/products/auralie-open-back-sequin-mini-dress-smoked-bronze", "/products/evelisse-cowl-neck-velvet-mini-dress-emerald-style-07", "/products/amalfi-dumpling-bag-large-burgundy", "/cart"]) {
  const [mine, live] = await Promise.all([fetch(B + path).then((r) => r.text()), fetch(LIVE + path).then((r) => r.text())]);
  console.log(`${path}: ${live.length} -> ${mine.length} bytes (${Math.round(100 - (mine.length / live.length) * 100)}% menor)`);
  if (mine.includes("offerCeilingByPrice")) fail(`${path} ainda tem o catálogo no HTML`);
  if (path.startsWith("/products/") && productLinks(mine) !== productLinks(live)) {
    fail(`${path} links de produto diferentes do site atual:\n--live\n${productLinks(live)}\n--novo\n${productLinks(mine)}`);
  }
}

// 2) API do catálogo: completa e sem custo/fornecedor
const cat = await fetch(B + "/api/store-catalog");
const list = await cat.json();
console.log("catalog api", cat.status, cat.headers.get("cache-control"), list.length, "products");
const banned = ["vendor", "stripepriceid", "description", "cost", "landed", "supplier", "aliexpress", "weightoz"];
const leaked = new Set();
for (const p of list) for (const k of Object.keys(p)) if (banned.some((b) => k.toLowerCase().includes(b))) leaked.add(k);
if (leaked.size) fail("campos sensíveis: " + [...leaked]);
if (list.length < 1000) fail("catálogo incompleto");

// 3) Navegador: produto -> sacola -> carrinho -> cupom -> checkout (interceptado, sem Stripe)
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(B + "/products/auralie-open-back-sequin-mini-dress-smoked-bronze", { waitUntil: "networkidle" });
const recos = await page.locator("a[href^='/products/']").count();
console.log("product page product links after catalog load:", recos);
await page.locator('[aria-label="Choose a size"] button:not([disabled])').first().click();
await page.getByRole("button", { name: "Add to bag" }).first().click();
await page.waitForTimeout(800);
const cart = await page.evaluate(() => JSON.parse(localStorage.getItem("amb-boutique-cart-v2") || "[]"));
console.log("cart after add:", cart.map((l) => `${l.slug} ${l.size} x${l.quantity} $${l.price}`));
if (cart.length !== 1) fail("adicionar à sacola não funcionou");

await page.goto(B + "/cart", { waitUntil: "networkidle" });
const lines = await page.locator(".hw-line").count();
console.log("cart page lines:", lines);
if (lines !== 1) fail("carrinho não restaurou");
await page.evaluate(() => localStorage.setItem("amb-boutique-promo-v1", "AMBWELCOME10"));
await page.reload({ waitUntil: "networkidle" });
const text = await page.locator("main").innerText();
console.log("cart text:", text.replace(/\s+/g, " ").slice(0, 600));

let checkoutBody = null;
await page.route("**/api/checkout", async (route) => {
  checkoutBody = route.request().postDataJSON();
  await route.fulfill({ status: 500, contentType: "application/json", body: '{"error":"test stop"}' });
});
const btn = page.getByRole("button", { name: /checkout/i }).first();
if (await btn.count()) { await btn.click(); await page.waitForTimeout(1500); }
console.log("checkout request:", JSON.stringify(checkoutBody));
if (!checkoutBody || !JSON.stringify(checkoutBody).includes("auralie-open-back-sequin-mini-dress-smoked-bronze")) fail("checkout não enviou o item");

await page.evaluate(() => localStorage.setItem("amb-saved-v1", JSON.stringify(["auralie-open-back-sequin-mini-dress-smoked-bronze"])));
await page.goto(B + "/saved", { waitUntil: "networkidle" });
const savedOk = (await page.locator("main").innerText()).includes("Auralie");
console.log("saved page has product:", savedOk);
if (!savedOk) fail("favoritos não mostraram o produto");
await page.goto(B + "/fit-finder", { waitUntil: "networkidle" });
console.log("fit finder:", await page.locator("#fit-results-title").innerText().catch(() => "n/a"));

console.log("page errors:", errors.length ? errors : "none");
if (errors.length) fail("erros de JS");
await browser.close();
