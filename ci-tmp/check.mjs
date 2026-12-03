const BASE = "http://localhost:3000";
let fail = 0;
const bad = (m) => { fail++; console.log("FAIL", m); };
const get = async (path, headers = {}) => { const r = await fetch(BASE + path, { redirect: "manual", headers }); return { status: r.status, location: r.headers.get("location"), text: await r.text() }; };
const P = "marlow-suede-bucket-small-black";
const cases = [
  ["/", "US"], ["/uk", "UK"], ["/au", "AU"], ["/ca", "CA"], ["/nz", "NZ"],
  ["/collections", "US"], ["/uk/collections", "UK"], ["/collections/dresses", "US"], ["/uk/collections/dresses", "UK"], ["/nz/collections/bags", "NZ"],
  [`/products/${P}`, "US"], [`/uk/products/${P}`, "UK"], [`/au/products/${P}`, "AU"], [`/ca/products/${P}`, "CA"],
  ["/guides", "US"], ["/uk/guides", "UK"], ["/guides/velvet-midi-dresses", "US"], ["/au/guides/summer-wedding-guest-dresses", "AU"],
];
const sym = { US: "$", UK: "£", AU: "A$", CA: "CA$", NZ: "NZ$" };
for (const [path, market] of cases) {
  const { status, text } = await get(path);
  if (status !== 200) { bad(`${path} HTTP ${status}`); continue; }
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(text)?.[1];
  const alts = [...text.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map((m) => `${m[1]}=${m[2].replace("https://www.ambboutique.online", "")}`);
  const title = /<title>([^<]*)<\/title>/.exec(text)?.[1];
  const ld = [...text.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
  const product = ld.find((d) => d["@type"] === "Product");
  const hasSym = market === "US" ? true : text.includes(sym[market]);
  console.log(`${path} | ${title} | canonical=${canonical?.replace("https://www.ambboutique.online", "")} | hreflang=${alts.length} | local-price-in-html=${hasSym}${product ? ` | offer=${product.offers.price} ${product.offers.priceCurrency} url=${product.offers.url.replace("https://www.ambboutique.online", "")} ship=${product.offers.shippingDetails[0].shippingRate.currency}` : ""}`);
  const expectedCanonical = path === "/" ? "https://www.ambboutique.online" : `https://www.ambboutique.online${path}`;
  if (canonical !== expectedCanonical && !(path === "/" && canonical === "https://www.ambboutique.online/")) bad(`${path} canonical ${canonical}`);
  if (alts.length !== 6) bad(`${path} hreflang ${alts.length}: ${alts.join(" ")}`);
  if (!hasSym) bad(`${path} sem preço em ${sym[market]} no HTML`);
  if (product && product.offers.priceCurrency !== { US: "USD", UK: "GBP", AU: "AUD", CA: "CAD", NZ: "NZD" }[market]) bad(`${path} offer currency`);
}
console.log("hreflang exemplo:", [...(await get(`/uk/products/${P}`)).text.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map((m) => `${m[1]} ${m[2]}`).join(" | "));
// redirect apex -> www
const r1 = await get(`/products/${P}?size=S`, { host: "ambboutique.online" });
console.log("apex page:", r1.status, r1.location);
if (![301, 308].includes(r1.status) || r1.location !== `https://www.ambboutique.online/products/${P}?size=S`) bad("apex não redireciona para www");
const r2 = await fetch(BASE + "/api/store-catalog", { headers: { host: "ambboutique.online" }, redirect: "manual" });
console.log("apex /api:", r2.status);
if ([301, 307, 308].includes(r2.status)) bad("/api redirecionado");
const r3 = await get("/products/x", { host: "www.ambboutique.online" });
if ([301, 308].includes(r3.status) && r3.location?.includes("www.ambboutique.online/products/x")) bad("www em loop");
// feeds
for (const [path, cur, country, prefix] of [["/google-merchant-feed.xml", "USD", "US", ""], ["/google-merchant-feed/uk.xml", "GBP", "GB", "/uk"], ["/google-merchant-feed/au.xml", "AUD", "AU", "/au"]]) {
  const { status, text } = await get(path);
  const item = text.split("<item>")[1] || "";
  const price = /<g:price>([^<]+)<\/g:price>/.exec(item)?.[1];
  const link = /<g:link>([^<]+)<\/g:link>/.exec(item)?.[1];
  const countries = [...item.matchAll(/<g:country>(\w+)/g)].map((m) => m[1]).join(",");
  console.log(`${path} ${status} items=${text.split("<item>").length - 1} price=${price} link=${link} ship=${countries}`);
  if (status !== 200 || !price?.endsWith(cur) || !link?.startsWith(`https://www.ambboutique.online${prefix}/products/`) || (prefix && countries !== country)) bad(`feed ${path}`);
}
const sm = (await get("/sitemap.xml")).text;
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
console.log("sitemap:", locs.length, "uk:", locs.filter((u) => u.includes(".online/uk")).length, "bytes:", sm.length);
for (const u of locs.filter((u) => /\/(uk|nz)\/(collections\/[^/]+|guides\/[^/]+)$/.test(u)).slice(0, 40)) { const s = (await get(u.replace("https://www.ambboutique.online", ""))).status; if (s !== 200) bad(`sitemap ${u} ${s}`); }
const cols = (await get("/collections")).text;
console.log("/collections title:", /<title>([^<]*)/.exec(cols)?.[1]);
console.log(fail ? `\n${fail} FALHAS` : "\nTUDO OK");
process.exit(fail ? 1 : 0);
