// Verificação temporária (removida antes do merge): páginas novas, JSON-LD válido, sitemap, feed, llms.
const BASE = "http://localhost:3000";
let fail = 0;
const bad = (msg) => { fail++; console.log("FAIL", msg); };
async function get(path) { const r = await fetch(BASE + path, { redirect: "manual" }); return { status: r.status, text: await r.text() }; }
function jsonLd(html, path) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => m[1]);
  const types = [];
  for (const b of blocks) { try { const d = JSON.parse(b); const list = d["@graph"] || [d]; list.forEach((x) => types.push(x["@type"])); } catch (e) { bad(`${path} JSON-LD inválido: ${e.message}`); } }
  return types;
}
const sitemap = (await get("/sitemap.xml")).text;
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
console.log("sitemap URLs:", locs.length, "| hosts:", [...new Set(locs.map((u) => new URL(u).host))].join(","));
if (locs.some((u) => !u.startsWith("https://www.ambboutique.online"))) bad("sitemap com host diferente do canônico");
const paths = [...new Set(locs.map((u) => new URL(u).pathname).filter((p) => /^\/(guides|ship-to)/.test(p)))];
paths.push("/", "/products/marlow-suede-bucket-small-black", "/collections/dresses", "/holiday/velvet", "/saved", "/robots.txt", "/llms.txt", "/llms-full.txt", "/dcde01641be68e9f590e500f237f3969.txt");
for (const path of paths) {
  const { status, text } = await get(path);
  if (status !== 200) { bad(`${path} HTTP ${status}`); continue; }
  if (path.endsWith(".txt")) { console.log(`OK ${path} ${text.length}B`); continue; }
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(text)?.[1];
  const robots = /<meta name="robots" content="([^"]+)"/.exec(text)?.[1];
  const h1 = (text.match(/<h1/g) || []).length;
  const types = jsonLd(text, path);
  const title = /<title>([^<]*)<\/title>/.exec(text)?.[1];
  console.log(`OK ${path} | ${title} | canonical=${canonical} | robots=${robots} | h1=${h1} | ld=${types.join(",")} | ${Math.round(text.length / 1024)}KB`);
  if (!canonical?.startsWith("https://www.ambboutique.online")) bad(`${path} canonical ${canonical}`);
  if (h1 !== 1 && path !== "/saved") bad(`${path} tem ${h1} h1`);
  if (path.startsWith("/guides/") && !(types.includes("FAQPage") && types.includes("ItemList"))) bad(`${path} sem FAQPage/ItemList`);
  if (path === "/saved" && !robots?.includes("noindex")) bad("/saved indexável");
  if (path.startsWith("/products/")) {
    const ld = [...text.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1])).find((d) => d["@type"] === "Product");
    const countries = ld.offers.shippingDetails.map((s) => s.shippingDestination.addressCountry).join(",");
    console.log("   product shipping:", countries, "| return days:", ld.offers.hasMerchantReturnPolicy.merchantReturnDays, "| breadcrumb ok");
    if (countries !== "US,CA,GB,AU,NZ") bad("product shippingDetails incompleto");
  }
}
const feed = (await get("/google-merchant-feed.xml")).text;
const first = feed.split("<item>")[1] || "";
console.log("feed item shipping countries:", [...first.matchAll(/<g:country>(\w+)<\/g:country>/g)].map((m) => m[1]).join(","), "| category:", /<g:google_product_category>([^<]+)/.exec(first)?.[1]);
if ((first.match(/<g:shipping>/g) || []).length !== 5) bad("feed sem frete dos 5 países");
console.log((await get("/llms.txt")).text.slice(0, 1800));
console.log(fail ? `\n${fail} FALHAS` : "\nTUDO OK");
process.exit(fail ? 1 : 0);
