#!/usr/bin/env node
// Envia as URLs do sitemap ao IndexNow (Bing, Yandex, Seznam, Naver; o Bing alimenta ChatGPT search e Copilot).
// Uso, depois do deploy:  node scripts/indexnow-submit.mjs [filtro-regex]
//   ex.: node scripts/indexnow-submit.mjs "/(guides|ship-to)/"   (sem filtro = sitemap inteiro, em lotes de 10.000)
import { readdirSync } from "node:fs";

const SITE = "https://www.ambboutique.online";
const key = readdirSync(new URL("../public/", import.meta.url)).find((file) => /^[0-9a-f]{32}\.txt$/.test(file))?.replace(/\.txt$/, "");
if (!key) throw new Error("Chave IndexNow não encontrada em public/<32 hex>.txt");

const dryRun = process.argv.includes("--dry-run");
const patternArg = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
const filter = patternArg ? new RegExp(patternArg) : null;
if (dryRun) {
  console.log(`IndexNow dry-run ok: host=${new URL(SITE).host} key=${key} keyLocation=${SITE}/${key}.txt`);
  process.exit(0);
}
const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]).filter((url) => !filter || filter.test(url));
console.log(`${urls.length} URLs`);
for (let start = 0; start < urls.length; start += 10000) {
  const batch = urls.slice(start, start + 10000);
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList: batch }),
  });
  console.log(`lote ${start / 10000 + 1}: HTTP ${response.status}`);
}
