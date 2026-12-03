import { chromium, devices } from "playwright";
const browser = await chromium.launch();
let fail = 0;
for (const [name, device] of [["iPhone 13", devices["iPhone 13"]], ["Desktop", { viewport: { width: 1440, height: 900 } }]]) {
  const page = await browser.newPage(device);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of ["/uk", "/uk/collections/dresses", "/uk/products/marlow-suede-bucket-small-black", "/au/guides/summer-wedding-guest-dresses", "/products/marlow-suede-bucket-small-black"]) {
    await page.goto("http://localhost:3000" + path, { waitUntil: "load", timeout: 90000 }); await page.waitForTimeout(2000);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const firstCardHref = await page.locator(".product-card a").first().getAttribute("href").catch(() => null);
    const currency = await page.locator("select[aria-label='Market and currency']").first().inputValue().catch(() => "?");
    console.log(`${name} ${path} overflow=${over} currency=${currency} firstCard=${firstCardHref} errors=${errors.length}`);
    if (over > 1) fail++;
    if (path.startsWith("/uk") && currency !== "UK") fail++;
    if (path.startsWith("/uk/collections") && !firstCardHref?.startsWith("/uk/products/")) fail++;
    if (path === "/uk/products/marlow-suede-bucket-small-black") await page.screenshot({ path: `shots/${name.replace(/\s/g, "")}-uk-product.png` });
  }
  // trocar moeda na loja UK leva para a loja AU
  await page.goto("http://localhost:3000/uk/products/marlow-suede-bucket-small-black", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const select = page.locator("select[aria-label='Market and currency']").first();
  if (await select.isVisible()) { await select.selectOption("AU"); await page.waitForURL(/\/au\/products\//, { timeout: 15000 }).catch(() => {}); }
  console.log(`${name} switch UK->AU url=${page.url()}`);
  if (await select.isVisible() && !page.url().includes("/au/products/")) fail++;
  if (errors.length) { console.log(errors.slice(0, 3)); fail++; }
}
await browser.close();
process.exit(fail ? 1 : 0);
