# Product preparation implementation — 2026-10-05

Status: implementation and scoped offline verification complete; independent integration/runtime review pending. No production-readiness claim.

## Scope and behavior

- Added optional `Product.fulfillment: { kind: "made-to-order" | "extended-preparation"; notice: string }` and one pure `getPreparationNotice` helper.
- PDP displays the notice above purchase buttons and inside Shipping & Returns; affected products do not display scarcity wording implying ready inventory.
- Drawer, cart and embedded checkout summary resolve notices from the current catalog by slug. Persisted/client-supplied notice text is not trusted.
- Checkout resolves canonical notices on the server; puts them in Stripe product description/metadata and existing journey cart JSON. Session metadata holds a deduplicated fallback. Shipping charges/services are unchanged; the unsupported total `delivery_estimate` is omitted when any basket item requires extra preparation.
- Affected PDP JSON-LD omits the default short `deliveryTime` instead of publishing unsupported handling time. Price, stock availability and shipping charges stay unchanged.
- Confirmation reads the saved per-line notice; session metadata is a fallback. The existing market window is labeled transit after preparation and dispatch, never a total delivery window. HTML output escapes preparation text.
- Product objects/import data, policies, catalog images, prices and stock were not changed by this implementation. Root owns the nine product configurations. `app/layout.tsx` changes belong to root.

## Files

`app/data.ts`, `app/product-fulfillment.ts`, `app/store-provider.tsx`, `app/products/[slug]/product-detail.tsx`, `app/products/[slug]/page.tsx`, `app/cart/page.tsx`, `app/checkout/embedded-checkout.tsx`, `app/api/checkout/route.ts`, `app/email/commerce-lifecycle.ts`, `app/email/template.ts`, `scripts/test-product-fulfillment.mjs`.

## Evidence

- `node scripts/test-product-fulfillment.mjs`: PASS. Real checkout handler, server PDP JSON-LD, lifecycle and confirmation renderer executed with payment/SQL/email boundaries replaced in memory and global network fetch forbidden. Normal checkout parity tested across US/CA/UK/AU/NZ against fixed local pre-change commit `3835c8ce5979941c69c25742a232a3c2d66695a7`; extended/mixed behavior tested for five baskets. Canonical notices, stale-catalog confirmation snapshot, metadata fallback, unchanged rates/amounts, HTML escaping and international 64 oz guard passed.
- `node scripts/test-size-pricing.mjs`: PASS.
- `node scripts/test-store-manager-catalog.mjs`: PASS at 467 products; baseline 444 preserved.
- `node scripts/verify-catalogue-variants.mjs`: PASS at 467 products.
- `node node_modules/typescript/bin/tsc --noEmit`: PASS after correcting a duplicate local map declaration during implementation.
- Scoped ESLint for all changed app files and the new test script: PASS.
- Vercel React checklist: no added effect or state; derived text during render, existing lookup map reused, stable callback, direct type-only helper dependency, serialized optional data, no new request waterfall or client catalog copy.
- Parent separately reports production build (526 pages), typecheck and lint PASS before final product integration; this receipt does not substitute that report for final 482-product build/runtime evidence.

## Remaining integration checks

Root must populate the nine product fields from `review-fulfillment-20261005.json`, build the final catalog, and obtain an independent review. Local browser review is waiting for root's final server-ready notification. It must verify the nine notices, one unaffected product, four gallery images per final product, add-to-bag/drawer/cart and restored cart without initiating checkout. No real Stripe session, order, payment, email, database write, commit or deployment was performed during this task.
