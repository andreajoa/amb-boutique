import { chromium, devices } from "playwright";
const browser = await chromium.launch();
let fail = 0;
for (const [name, device] of [["iPhone 13", devices["iPhone 13"]], ["Pixel 7", devices["Pixel 7"]], ["Desktop", { viewport: { width: 1440, height: 900 } }]]) {
  const page = await browser.newPage(device);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of ["/guides", "/guides/winter-wedding-guest-dresses", "/guides/summer-wedding-guest-dresses", "/ship-to/united-kingdom", "/ship-to/australia", "/products/marlow-suede-bucket-small-black"]) {
    await page.goto("http://localhost:3000" + path, { waitUntil: "load", timeout: 60000 }); await page.waitForTimeout(1500); void ({ });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const cards = await page.locator(".product-card").count();
    console.log(`${name} ${path} overflow=${over} cards=${cards} errors=${errors.length}`);
    if (over > 1) fail++;
    if (path.startsWith("/guides/") && cards === 0) fail++;
    if (path.includes("winter") || path.includes("united-kingdom")) await page.screenshot({ path: `shots/${name.replace(/\s/g, "")}-${path.split("/").pop()}.png`, fullPage: false });
  }
  if (errors.length) { console.log(errors.slice(0, 3)); fail++; }
}
await browser.close();
process.exit(fail ? 1 : 0);
