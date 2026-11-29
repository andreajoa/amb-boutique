# Product preparation disclosure — read-only review 2026-10-05

**The minimum safe implementation is a product-specific preparation notice carried through PDP, bag, checkout and confirmation, plus suppression of the contradictory short handling/delivery estimates for these products.** The current Shipping Policy already permits made-to-order/preorder disclosure on the relevant PDP. No change to AMB prices, inventory, shipping charges or returns policy is needed for this disclosure.

## Actual source evidence

Elaris `3256812807042028`: native properties Supply Type=Non-Spot, Production Time=7–15 Days and a product-wide custom-made notice. The detail says dresses are produced after ordering and describes10–30days of tailoring. The source itself has conflicting windows; model color/standard sizes are not expressly exempt. Use the longer10–30days as an approximate production allowance, before dispatch, not an arrival guarantee. Do not translate its unspecific days into business days or promise calendar-day precision.

Proposed customer copy: **Made to order. Please allow approximately 10–30 days for production before dispatch. Delivery time is additional.**

Calienne `3256811405926531`: Supply Type=Non-Spot. Its description is a generic recycled DHgate template that gives3–15workingdays processing, varying with product/stock. The recovered record does **not** explicitly say every standard-size suit is custom produced after payment. Do not assert that stronger fact. The existing supplier-page snapshot additionally says ships within16days; it does not prove immediate physical inventory. A preparation notice is justified; its provenance is weaker than Elaris’s direct production statement.

Proposed copy for all8 Calienne colors: **Extended preparation. Please allow approximately 3–15 business days before dispatch. Delivery time is additional.**

These source details are in `../amb-product-evidence-2026-10-04/continuation-20261005-native/<source>-payloads.json`. Raw payload retrieval is not a new supplier refresh. Positive captured SKU stocks are preserved as ordering quantities; they do not prove dispatch readiness. Six pending Elowyn products have no preparation exception established in this review.

## Incompatible or missing promises

| Location | Current behavior | Minimal adjustment |
|---|---|---|
| `app/products/[slug]/product-detail.tsx:142,151` | Available to order/OnlyNleft; generic accordion defers timing to checkout | For fulfillment exception show its notice above Add to Bag/Buy Now and repeat in Shipping accordion. Keep purchase controls and recorded stock. Avoid stock scarcity implying ready garments. |
| `app/products/[slug]/page.tsx:104` | JSON-LD always claims1–3DAY handling | Conditionally omit the fixed deliveryTime object for these products until day semantics are verified; retain shipping rate and other product data. Do not retain1–3handling. |
| `app/store-provider.tsx:372`, `app/cart/page.tsx:20` | Size/color only | Resolve current catalog product by line slug and display preparation notice for each affected line, including restored carts. |
| `app/checkout/embedded-checkout.tsx:32` | No line-specific preparation | Repeat affected line notices beside order summary before payment. SanDiego branding does not substitute for preparation disclosure. |
| `app/api/checkout/route.ts:127,150` | Stripe estimates only12–18businessdays transit | For carts containing any fulfillment exception, omit this unsupported total delivery_estimate and display canonical production/preparation text in Stripe line description and custom_text. Keep rate, service, taxes and all pricing. |
| `app/email/commerce-lifecycle.ts:231`, `app/email/template.ts:388` | Confirmation repeats market-only estimated deliverywindow | Preserve preparation notice from checkout snapshot, show it in confirmation and label market range as **transit after dispatch**. This is the existing transactional render path, not a new campaign/send. |
| `app/[page]/page.tsx:50` | In-stock1–3businessdays; made-to-order disclosed on PDP; market transit after dispatch | Already supports the exception. Keep this policy. |

No delivery window should add10–30days to12–18businessdays numerically: these units differ, source timing is uncertain, and no dispatch date exists. For a mixed basket, describe each affected item and state delivery follows preparation. Do not promise combined shipping, split shipping or a specific total arrival date without an operational rule.

## Concrete minimal product field

Add optional `fulfillment?: { kind: "made-to-order" | "extended-preparation"; notice: string }` to Product in `app/data.ts`. Add the values to the single Elaris object and all8 Calienne objects on integration. One helper in e.g. `app/product-fulfillment.ts` returns notice/hasExtendedPreparation from canonical catalog data. The companion JSON gives exact9slug→field values. Existing444baseline and23approved product objects do not need new fields.

Client views can resolve by current catalog slug (already done by drawer). Server checkout derives all timing from canonical Product, never submitted client strings. Snapshot optional `preparationNotice` per affected line in the existing journey JSON and Stripe product metadata. This avoids changing DBschema and preserves what was disclosed even if catalog text later changes. Order confirmation reads the checkout snapshot, not a future catalog value. No numeric price or supplier mapping change is involved.

Schema handlingTime represents pre-dispatch delay, while transitTime begins after shipping. Its conventional DAY representation is generally interpreted as business days, so assigning Elaris10–30unspecifieddays blindly creates another mismatch. Omit unsupported numeric timing until verified; do not replace it with a fabricated number. [Schema.org ShippingDeliveryTime](https://schema.org/ShippingDeliveryTime).

Stripe supports customer custom_text in the Checkout Session creation interface. The existing route already uses it, so conditional wording does not require a new payment flow. Verify optional omission of shipping delivery_estimate against installed Stripe types when implementation starts; local node_modules was unavailable in this read-only pass. [Stripe Checkout creation](https://docs.stripe.com/api/checkout/sessions/create).

All4 Merchant feed implementations currently infer in_stock solely from positive stock. Their timing/availability output should be reviewed for the exception consistently with the PDP; do not fabricate a fixed restock/availability date, force stock0, or blindly map made-to-order to preorder/backorder. Those states require distinct evidence. [Google availability specification](https://support.google.com/merchants/answer/6324448?hl=en).

## Commercial behavior preserved

The AMB Returns Policy allows30day return requests and has no made-to-order exclusion. Supplier-side no-reason-return restrictions do not automatically change AMB customer terms. Keep the AMB return policy, and do not label these items final sale or non-returnable through this timing change. The costs/support implications belong to the shop’s existing fulfillment process; this review gives no legal advice.

Existing checkout rejects international parcels over64oz. Elaris and Calienne are70.55oz, so CA/UK/AU/NZ currently require carrier assistance; US checkout remains in scope. This guard is preexisting and must not be bypassed to implement production disclosure. Keep charges/free-shipping and stock identities unchanged.

## Validation after implementation

Use offline Stripe/journey mocks for standard-only, Elaris-only, Calienne-only and mixed carts: correct canonical notices, suppressed unsupported total delivery estimate only for affected carts, identical charges/prices, default behavior preserved. Verify PDP/bag/checkout notice visibility including restored carts; parse JSON-LD for absence of contradictory1–3handling. Render confirmation locally from snapshot without sending. No payment/order/email/seller contact is needed.

This task read app/policies/source evidence and wrote only `.gauntlet/review-fulfillment-20261005.md/json`. No application or policy was edited and no external state changed. User authorization for approximate generated backs remains valid; fulfillment disclosure is independent of that image decision.
