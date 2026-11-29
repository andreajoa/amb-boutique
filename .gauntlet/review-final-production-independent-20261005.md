# Independent final production verification — 2026-10-05

Status: **DEPLOYMENT READY CONFIRMED; PUBLIC HTTP VERIFICATION BLOCKED**. No HTTP/browser acceptance is claimed for the final deployment.

## Production deployment identity

The Vercel connected `get_deployment` tool queried `www.ambboutique.online` with git information. It returned deployment `dpl_EJDsQJLPwLAFX86dFDgNw2dc23u8`, `readyState: READY`, `target: production`, commit `b66ac74c5a6b57ba2a3c3a04ae8ade4b15718b98`, and both `www.ambboutique.online` / `ambboutique.online` aliases. This independently confirms the requested new commit reached the production alias; it does not prove public route responses or checkout behavior.

Metadata receipt: `final-batch-production-deployment-independent-20261005.json` in the sibling evidence directory.

## Actual public-read attempts

- Shell Node GET of `/products/elaris-ruffle-gown-butter-yellow`: failed with `ENOTFOUND` for `www.ambboutique.online`.
- Shell Node GET of `/sitemap.xml`: same `ENOTFOUND`.
- Standard web open of the homepage, Elaris PDP and sitemap: all returned inaccessible/internal error.
- The complete final verifier was executed after READY confirmation. It stopped at its first sitemap GET, with `fetch failed`, cause `ENOTFOUND`, at 2026-10-06T02:52:23.730Z. Products verified: 0; image bytes verified: 0; canonical rendered notices verified: 0. No expected result was substituted for actual HTTP evidence.

No protection bypass links, alternate IP/host/port, permission escalation or sandbox workaround were used. The production browser was not opened; no analytics, cart, checkout, payment, order, email or backend mutation was performed.

## Prepared read-only verifier

`/private/tmp/amb-oct05-private/verify-production-final-independent.mjs` is a separate adapted verifier. `node --check` passed. The original verifier and historical production receipts were not changed.

When ordinary public DNS/HTTP access becomes available, this verifier requires the matching READY production commit receipt and reads only GET URLs. It checks:

- Exact 482 product sitemap URLs, including all 444 baseline and all 38 approved batch slugs.
- Public homepage exact-once Pinterest verification token in the actual head.
- All 38 PDPs: HTTP200, correct name, default selected-size price, raw size buttons, availability, visible price, exact four gallery `<img>` URLs and product JSON-LD.
- Calista S/M/L query-selected structured prices.
- Nine canonical preparation notices before Add to Bag and in Shipping & Returns; omitted unsupported JSON-LD deliveryTime. Ordinary batch products preserve the 1–3 handling window and have no preparation notice.
- All 152 deployed WebP responses: actual 1600×1600 metadata and SHA-256 exactly matching the approved local public asset bytes.
- Unauthenticated catalogue GET remains401.

It writes only `final-batch-production-http-independent-20261005.json` in the sibling evidence directory. The actual blocked run is recorded there. No browser scripts or side effects are executed by fetching HTML as text.

## Remaining verification

All public page/image/sitemap/Pinterest/notices checks remain blocked in this review. Earlier local data, source-SKU, image approvals and offline functional receipts remain valid in their own scopes. Current supplier inventory and Manager production readback are outside this review and handled separately by root. Screenshots/interactions/cart reload were not executed. The Vercel READY result must not be presented as their PASS.
