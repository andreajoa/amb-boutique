import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("qa", { recursive: true });
const base = "http://localhost:3100/";
const browser = await chromium.launch();
const problems = [];
async function run(name, ctxOpts, reduced = false) {
  const ctx = await browser.newContext({ ...ctxOpts, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(base, { waitUntil: "networkidle" });
  const box = await page.evaluate(() => { const s = document.querySelector(".ds"); if (!s) return null; const r = s.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, vh: innerHeight }; });
  if (!box) { problems.push(`${name}: .ds not found`); await ctx.close(); return; }
  const stops = reduced ? [0] : [0, 0.5, 1];
  for (const [i, f] of stops.entries()) {
    await page.evaluate((y) => scrollTo(0, y), box.top + (box.h - box.vh) * f);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `qa/${name}-${i}.png` });
  }
  if (reduced) { await page.click(".ds-pick button:nth-child(2)"); await page.waitForTimeout(400); await page.screenshot({ path: `qa/${name}-click.png` }); }
  const info = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - innerWidth,
    active: document.querySelector(".ds-name")?.textContent,
    imgs: [...document.querySelectorAll(".ds-cut img")].map((i) => ({ src: i.currentSrc, ok: i.complete && i.naturalWidth > 0 })),
  }));
  console.log(name, JSON.stringify({ box, info, errors }));
  if (info.overflowX > 0) problems.push(`${name}: horizontal overflow ${info.overflowX}`);
  if (errors.length) problems.push(`${name}: ${errors.length} console errors`);
  await ctx.close();
}
await run("desktop", { viewport: { width: 1440, height: 900 } });
await run("laptop", { viewport: { width: 1280, height: 720 } });
await run("iphone", devices["iPhone 13"]);
await run("pixel", devices["Pixel 7"]);
await run("reduced", { viewport: { width: 1440, height: 900 } }, true);
// alpha dos recortes servido pela rota /media
const r = await fetch("http://localhost:3100/media/640/editorial/depth/velvet-burgundy.webp");
console.log("media", r.status, r.headers.get("content-type"), (await r.arrayBuffer()).byteLength);
await browser.close();
console.log("PROBLEMS", JSON.stringify(problems));
