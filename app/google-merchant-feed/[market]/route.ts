import { merchantFeedResponse } from "../../merchant-feed";
import { countryMarkets, marketPrefix } from "../../market-path";

// /google-merchant-feed/ca.xml · uk.xml · au.xml · nz.xml — um feed por país no Merchant Center.
export const revalidate = 3600;

export function generateStaticParams() {
  return countryMarkets.map((market) => ({ market: `${marketPrefix[market]}.xml` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ market: string }> }) {
  const { market: file } = await params;
  const market = countryMarkets.find((code) => `${marketPrefix[code]}.xml` === file.toLowerCase());
  if (!market) return new Response("Not found", { status: 404 });
  return merchantFeedResponse(market);
}
