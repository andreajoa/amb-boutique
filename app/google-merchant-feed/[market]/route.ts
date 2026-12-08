import { gzipSync } from "node:zlib";
import { buildMerchantFeed, merchantFeedResponse } from "../../merchant-feed";
import { buildUsMerchantFeed } from "../../merchant-feed-us";
import { countryMarkets, marketPrefix } from "../../market-path";

// /google-merchant-feed/ca.xml · uk.xml · au.xml · nz.xml — um feed por país no Merchant Center.
// /google-merchant-feed/{ca,uk,au,nz,us}.xml.gz — o mesmo XML já compactado (~370 KB em vez de 16 MB).
// O Merchant lê .gz direto, e a Cloudflare guarda .gz no cache da borda (.xml ela não guarda). Assim a
// busca diária não depende da vazão do servidor: em 08/12/2026 o servidor lento entregou CA e NZ cortados
// ("Bad XML tag") e o Merchant derrubou ~7,5 mil produtos em cada país.
// us.xml.gz = fonte EUA (mesmo conteúdo de /api/feed/google-merchant: 1 item por tamanho).
export const revalidate = 3600;

const gzipHeaders = {
  "Content-Type": "application/gzip",
  "Content-Disposition": "inline",
  "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
};

function gzipResponse(xml: string) {
  return new Response(new Uint8Array(gzipSync(xml, { level: 9 })), { headers: gzipHeaders });
}

export function generateStaticParams() {
  return [
    ...countryMarkets.map((market) => ({ market: `${marketPrefix[market]}.xml` })),
    ...countryMarkets.map((market) => ({ market: `${marketPrefix[market]}.xml.gz` })),
    { market: "us.xml.gz" },
  ];
}

export async function GET(_request: Request, { params }: { params: Promise<{ market: string }> }) {
  const { market: raw } = await params;
  const file = raw.toLowerCase();
  if (file === "us.xml.gz") return gzipResponse(buildUsMerchantFeed());
  const gz = file.endsWith(".xml.gz");
  const base = gz ? file.slice(0, -3) : file;
  const market = countryMarkets.find((code) => `${marketPrefix[code]}.xml` === base);
  if (!market) return new Response("Not found", { status: 404 });
  return gz ? gzipResponse(buildMerchantFeed(market)) : merchantFeedResponse(market);
}
