import type { MarketCode } from "../commerce";
import { products } from "../data";
import { HomeSeoGeoBlock } from "../home-seo-geo";
import { valentineWindowActive } from "../valentine/window";
import { CollectionsClient } from "./collections-client";
import { toCollectionProducts } from "./collection-products";

export function renderShopAllPage(market: MarketCode = "US") {
  const mode = valentineWindowActive() ? "valentine" : "current";
  const eligible = market === "US" ? products : products.filter((p) => !p.shipsToUsOnly);
  return (
    <CollectionsClient
      products={toCollectionProducts(eligible)}
      seoFooter={<HomeSeoGeoBlock mode={mode} market={market} />}
    />
  );
}
