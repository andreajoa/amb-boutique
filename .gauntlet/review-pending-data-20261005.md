# Independent audit: 15 pending AMB products — 2026-10-05

**No numeric changes to the 15 drafts are supported by the captured evidence.** All 100 standard-size SKUs passed 14 assertions each (1,400 checks). Final cost/price, selected sizes and aggregate stock match the available source records. All15 remain unpublished. The user now permits approximate generated backs after AliExpress research; this data audit does not independently approve those galleries.

## Source freshness and reliability

The drafts were selected by subtracting the 23 approved release slugs from the 38 draft products. Final prices come from `editor-props-after-repricing.json`, corroborated SKU by SKU with `repricing-plan.json` and the successful supplier snapshot. The old record exports were taken before repricing, so their sale-price blanks/old values are superseded. Source IDs, raw color strings and SKU IDs provide the identity join; similar color names do not substitute for them.

`supplier-cost-refresh.json` contains HTTP500 transaction-expiry errors for Elowyn and Calienne. Those errors are superseded by successful HTTP200 receipts in `large-sku-production-verification.json`. Repricing success is separately recorded in `sale-prices-production-verification.json`. Elaris has a successful original refresh.

| Family / source ID | Latest successful saved supplier check | Refresh completed | Native cost snapshot calculated | Final USD cost → sale |
|---|---|---|---|---|
| Elowyn `3256809742511895` | 2026-10-05T00:21:54.443Z | 2026-10-05T00:22:10.867Z | 2026-10-04T20:15:14.250Z | 36.28 → 108.90 |
| Calienne `3256811405926531` | 2026-10-05T00:22:36.493Z | 2026-10-05T00:22:54.617Z | 2026-10-04T20:00:23.595Z | 149.24 → 447.90 |
| Elaris `3256812807042028` | 2026-10-05T00:08:39.515Z | 2026-10-05T00:08:48.852Z | 2026-10-04T19:58:36.015Z | 109.98 → 330.90 |

Recovering `continuation-20261005-native/*payloads.json` on October5 did not refresh supplier data: embedded cost timestamps are October4, 19:58–20:15 UTC. The recovered official SKU stock agrees with the later saved supplier/editor receipts, but these files cannot establish availability at the present time. This audit used no live API or DB call.

## Prices and SKU costs

The rule is item plus AliExpress freight for one unit to US, multiplied by3 and rounded upward to the next price ending .90. Elowyn: item31.46 + freight4.82 =36.28; ×3=108.84 →108.90. Calienne:135.74 +13.50 =149.24; ×3=447.72 →447.90. Elaris:82.30 +27.68 =109.98; ×3=329.94 →330.90. These are the confirmed cost basis and final recorded prices for every selected SKU; no fallback from a display-only promotional page price was used.

## Pending products and captured inventory

| Draft slug | Raw source color | Standard sizes | Captured stock sum | Cost USD | Final sale USD |
|---|---|---|---:|---:|---:|
| `elowyn-ruched-mesh-maxi-dress-rose-floral` | `Rose Red` | S, M, L, XL, XXL | 3328 | 36.28 | 108.90 |
| `elowyn-ruched-mesh-maxi-dress-leopard` | `Dark Brown` | S, M, L, XL, XXL | 3330 | 36.28 | 108.90 |
| `elowyn-ruched-mesh-maxi-dress-black-mesh` | `black` | S, M, L, XL, XXL | 3329 | 36.28 | 108.90 |
| `elowyn-ruched-mesh-maxi-dress-fuchsia` | `Fuchsia` | S, M, L, XL, XXL | 3330 | 36.28 | 108.90 |
| `elowyn-ruched-mesh-maxi-dress-burgundy` | `Burgundy` | S, M, L, XL, XXL | 3327 | 36.28 | 108.90 |
| `elowyn-ruched-mesh-maxi-dress-brown-print` | `brown-1` | S, M, L, XL, XXL | 3327 | 36.28 | 108.90 |
| `calienne-rhinestone-suit-taupe` | `as the picture` | S, M, L, XL, XXL, XXXL, 4XL | 337 | 149.24 | 447.90 |
| `calienne-rhinestone-suit-blue` | `Blue` | S, M, L, XL, XXL, XXXL, 4XL | 350 | 149.24 | 447.90 |
| `calienne-rhinestone-suit-red` | `Red` | S, M, L, XL, XXL, XXXL, 4XL | 350 | 149.24 | 447.90 |
| `calienne-rhinestone-suit-grey` | `GRAY` | S, M, L, XL, XXL, XXXL, 4XL | 350 | 149.24 | 447.90 |
| `calienne-rhinestone-suit-forest` | `green` | S, M, L, XL, XXL, XXXL, 4XL | 350 | 149.24 | 447.90 |
| `calienne-rhinestone-suit-khaki` | `Khaki` | S, M, L, XL, XXL, XXXL, 4XL | 350 | 149.24 | 447.90 |
| `calienne-rhinestone-suit-orange` | `Orange` | S, M, L, XL, XXL, XXXL, 4XL | 350 | 149.24 | 447.90 |
| `calienne-rhinestone-suit-blush` | `Pink` | S, M, L, XL, XXL, XXXL, 4XL | 350 | 149.24 | 447.90 |
| `elaris-ruffle-gown-butter-yellow` | `model color` | 2, 4, 6, 8, 10, 12, 14, 16, 16W, 18 W, 20W, 22W, 24W, 26W | 279 | 109.98 | 330.90 |

All source quantities in this table are available=true/nonprovisional in the saved canonical editor and agree with successful supplier availability, official sku_available_stock, normalized native available_quantity and record exports. Stock is the sum of that color’s standard SKUs, not a quantity available for any one selected size. Every SKU, raw size, cost, freight, final price and quantity is listed in the companion JSON.

Elowyn standard sizes S/M/L/XL/XXL have no custom options. Calienne has seven standard sizes S/M/L/XL/XXL/XXXL/4XL: exclude all eight Custom size SKUs (one per color), including the Red custom SKU. Elaris has14 standard US sizes, retaining raw `18 W` spelling: exclude all14 Customized Color SKUs. Those excluded options are outside the100 pending SKUs and contribute no stock to the15 drafts.

## Red contradiction and required action

Calienne Red is **not proven to be out of stock by the available receipts**. The draft350 is seven standard SKUs ×50, independently corroborated by the native official response, old record, after-repricing editor, and successful supplier check at2026-10-05T00:22:36.493Z (refresh completed00:22:54.617Z). The handoff says Red has no stock. No later timestamped zero-stock receipt for this exact source/color/SKUs was found. The positive captured350 is accepted for future import. An arbitrary change350→0 is unsupported, and current live availability was not checked.

Concrete correction completed with parent authorization: removed unsupported handoff wording that singled out Red as out of stock, and added the positive timestamped evidence. No Red-specific availability block is supported by these records and no numeric draft correction is needed. Source Red SKUs: S12000056006918553; M12000056006918554; L12000056006918555; XL12000056006918556; XXL12000056006918557; XXXL12000056006918558; 4XL12000056006918559. Custom12000056006918560 remains excluded.

Elaris source terms remain a separate commercial gate: native product-wide customized/made-after-order10–30day wording needs accurate treatment for standard model-color SKUs. User authorization allows approximate generated backs after source research. Numeric stock279 does not prove immediate physical readiness. Calienne alternate color choices are names/swatches, not physical color references; numeric availability does not satisfy that image gate.

## Preserve and limitations

Preserve all15 slugs, sourceProductId/sourceColor case/spelling, exact sourceSkuId correspondence, standard size labels, final prices and landed unit costs, aggregate captured stock, weights and minimumMarginPercent. Preserve the444 baseline and23 approved release products. Existing approved customer names/gallery corrections should not be copied back from older drafts. Image/name/description approval is a separate review; no generated-gallery placeholder becomes release approval.

The only new files are this review and its JSON receipt. The handoff Red claim was corrected with parent authorization. No drafts, catalog or production values were changed; no refresh/API, payment, order, email or supplier contact occurred. Current live availability is unverified. Evidence hashes are frozen in the companion JSON.

## Concrete SKU table for future import

Captured positive quantities and final saved prices below are accepted for future import. Exact source identity and standard sizes must remain unchanged. Custom sizes/colors are excluded.

| Draft slug | sourceProductId | sourceColor | sourceSkuId | Size | Landed USD | Final sale USD | Stock | Available |
|---|---|---|---|---|---:|---:|---:|---|
| `elowyn-ruched-mesh-maxi-dress-rose-floral` | `3256809742511895` | `Rose Red` | `12000052611937605` | `S` | 36.28 | 108.90 | 665 | true |
| `elowyn-ruched-mesh-maxi-dress-rose-floral` | `3256809742511895` | `Rose Red` | `12000052611937606` | `M` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-rose-floral` | `3256809742511895` | `Rose Red` | `12000052611937607` | `L` | 36.28 | 108.90 | 665 | true |
| `elowyn-ruched-mesh-maxi-dress-rose-floral` | `3256809742511895` | `Rose Red` | `12000052611937608` | `XL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-rose-floral` | `3256809742511895` | `Rose Red` | `12000052611937609` | `XXL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-leopard` | `3256809742511895` | `Dark Brown` | `12000052611937610` | `S` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-leopard` | `3256809742511895` | `Dark Brown` | `12000052611937611` | `M` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-leopard` | `3256809742511895` | `Dark Brown` | `12000052611937612` | `L` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-leopard` | `3256809742511895` | `Dark Brown` | `12000052611937613` | `XL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-leopard` | `3256809742511895` | `Dark Brown` | `12000052611937614` | `XXL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-black-mesh` | `3256809742511895` | `black` | `12000052611937615` | `S` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-black-mesh` | `3256809742511895` | `black` | `12000052611937616` | `M` | 36.28 | 108.90 | 665 | true |
| `elowyn-ruched-mesh-maxi-dress-black-mesh` | `3256809742511895` | `black` | `12000052611937617` | `L` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-black-mesh` | `3256809742511895` | `black` | `12000052611937618` | `XL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-black-mesh` | `3256809742511895` | `black` | `12000052611937619` | `XXL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-fuchsia` | `3256809742511895` | `Fuchsia` | `12000052611937600` | `S` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-fuchsia` | `3256809742511895` | `Fuchsia` | `12000052611937601` | `M` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-fuchsia` | `3256809742511895` | `Fuchsia` | `12000052611937602` | `L` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-fuchsia` | `3256809742511895` | `Fuchsia` | `12000052611937603` | `XL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-fuchsia` | `3256809742511895` | `Fuchsia` | `12000052611937604` | `XXL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-burgundy` | `3256809742511895` | `Burgundy` | `12000052611937620` | `S` | 36.28 | 108.90 | 665 | true |
| `elowyn-ruched-mesh-maxi-dress-burgundy` | `3256809742511895` | `Burgundy` | `12000052611937621` | `M` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-burgundy` | `3256809742511895` | `Burgundy` | `12000052611937622` | `L` | 36.28 | 108.90 | 664 | true |
| `elowyn-ruched-mesh-maxi-dress-burgundy` | `3256809742511895` | `Burgundy` | `12000052611937623` | `XL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-burgundy` | `3256809742511895` | `Burgundy` | `12000052611937624` | `XXL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-brown-print` | `3256809742511895` | `brown-1` | `12000051130051059` | `S` | 36.28 | 108.90 | 665 | true |
| `elowyn-ruched-mesh-maxi-dress-brown-print` | `3256809742511895` | `brown-1` | `12000051130051060` | `M` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-brown-print` | `3256809742511895` | `brown-1` | `12000051130051061` | `L` | 36.28 | 108.90 | 664 | true |
| `elowyn-ruched-mesh-maxi-dress-brown-print` | `3256809742511895` | `brown-1` | `12000051130051062` | `XL` | 36.28 | 108.90 | 666 | true |
| `elowyn-ruched-mesh-maxi-dress-brown-print` | `3256809742511895` | `brown-1` | `12000051130051063` | `XXL` | 36.28 | 108.90 | 666 | true |
| `calienne-rhinestone-suit-taupe` | `3256811405926531` | `as the picture` | `12000056006918497` | `S` | 149.24 | 447.90 | 48 | true |
| `calienne-rhinestone-suit-taupe` | `3256811405926531` | `as the picture` | `12000056006918498` | `M` | 149.24 | 447.90 | 49 | true |
| `calienne-rhinestone-suit-taupe` | `3256811405926531` | `as the picture` | `12000056006918499` | `L` | 149.24 | 447.90 | 49 | true |
| `calienne-rhinestone-suit-taupe` | `3256811405926531` | `as the picture` | `12000056006918500` | `XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-taupe` | `3256811405926531` | `as the picture` | `12000056006918501` | `XXL` | 149.24 | 447.90 | 41 | true |
| `calienne-rhinestone-suit-taupe` | `3256811405926531` | `as the picture` | `12000056006918502` | `XXXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-taupe` | `3256811405926531` | `as the picture` | `12000056006918503` | `4XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blue` | `3256811405926531` | `Blue` | `12000056006918505` | `S` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blue` | `3256811405926531` | `Blue` | `12000056006918506` | `M` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blue` | `3256811405926531` | `Blue` | `12000056006918507` | `L` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blue` | `3256811405926531` | `Blue` | `12000056006918508` | `XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blue` | `3256811405926531` | `Blue` | `12000056006918509` | `XXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blue` | `3256811405926531` | `Blue` | `12000056006918510` | `XXXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blue` | `3256811405926531` | `Blue` | `12000056006918511` | `4XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-red` | `3256811405926531` | `Red` | `12000056006918553` | `S` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-red` | `3256811405926531` | `Red` | `12000056006918554` | `M` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-red` | `3256811405926531` | `Red` | `12000056006918555` | `L` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-red` | `3256811405926531` | `Red` | `12000056006918556` | `XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-red` | `3256811405926531` | `Red` | `12000056006918557` | `XXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-red` | `3256811405926531` | `Red` | `12000056006918558` | `XXXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-red` | `3256811405926531` | `Red` | `12000056006918559` | `4XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-grey` | `3256811405926531` | `GRAY` | `12000056006918513` | `S` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-grey` | `3256811405926531` | `GRAY` | `12000056006918514` | `M` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-grey` | `3256811405926531` | `GRAY` | `12000056006918515` | `L` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-grey` | `3256811405926531` | `GRAY` | `12000056006918516` | `XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-grey` | `3256811405926531` | `GRAY` | `12000056006918517` | `XXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-grey` | `3256811405926531` | `GRAY` | `12000056006918518` | `XXXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-grey` | `3256811405926531` | `GRAY` | `12000056006918519` | `4XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-forest` | `3256811405926531` | `green` | `12000056006918521` | `S` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-forest` | `3256811405926531` | `green` | `12000056006918522` | `M` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-forest` | `3256811405926531` | `green` | `12000056006918523` | `L` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-forest` | `3256811405926531` | `green` | `12000056006918524` | `XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-forest` | `3256811405926531` | `green` | `12000056006918525` | `XXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-forest` | `3256811405926531` | `green` | `12000056006918526` | `XXXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-forest` | `3256811405926531` | `green` | `12000056006918527` | `4XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-khaki` | `3256811405926531` | `Khaki` | `12000056006918529` | `S` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-khaki` | `3256811405926531` | `Khaki` | `12000056006918530` | `M` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-khaki` | `3256811405926531` | `Khaki` | `12000056006918531` | `L` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-khaki` | `3256811405926531` | `Khaki` | `12000056006918532` | `XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-khaki` | `3256811405926531` | `Khaki` | `12000056006918533` | `XXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-khaki` | `3256811405926531` | `Khaki` | `12000056006918534` | `XXXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-khaki` | `3256811405926531` | `Khaki` | `12000056006918535` | `4XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-orange` | `3256811405926531` | `Orange` | `12000056006918537` | `S` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-orange` | `3256811405926531` | `Orange` | `12000056006918538` | `M` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-orange` | `3256811405926531` | `Orange` | `12000056006918539` | `L` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-orange` | `3256811405926531` | `Orange` | `12000056006918540` | `XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-orange` | `3256811405926531` | `Orange` | `12000056006918541` | `XXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-orange` | `3256811405926531` | `Orange` | `12000056006918542` | `XXXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-orange` | `3256811405926531` | `Orange` | `12000056006918543` | `4XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blush` | `3256811405926531` | `Pink` | `12000056006918545` | `S` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blush` | `3256811405926531` | `Pink` | `12000056006918546` | `M` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blush` | `3256811405926531` | `Pink` | `12000056006918547` | `L` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blush` | `3256811405926531` | `Pink` | `12000056006918548` | `XL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blush` | `3256811405926531` | `Pink` | `12000056006918549` | `XXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blush` | `3256811405926531` | `Pink` | `12000056006918550` | `XXXL` | 149.24 | 447.90 | 50 | true |
| `calienne-rhinestone-suit-blush` | `3256811405926531` | `Pink` | `12000056006918551` | `4XL` | 149.24 | 447.90 | 50 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271934` | `2` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271935` | `4` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271936` | `6` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271937` | `8` | 109.98 | 330.90 | 19 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271938` | `10` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271939` | `12` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271940` | `14` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271941` | `16` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271942` | `16W` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271943` | `18 W` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271944` | `20W` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271945` | `22W` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271946` | `24W` | 109.98 | 330.90 | 20 | true |
| `elaris-ruffle-gown-butter-yellow` | `3256812807042028` | `model color` | `12000059937271947` | `26W` | 109.98 | 330.90 | 20 | true |
