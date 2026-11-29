# Final Manager runner review — 2026-10-06

Reviewed independently by `mesh_gallery_builder`. Scope: `/private/tmp/amb-oct05-continuation/final-manager-release.mjs`, the actual Manager catalogue scanner/reader, guarded Neon update and readback. No runner apply, database query, payment, email, order or external request was executed by this reviewer.

**Status: NOT READY for a live Manager activation claim. One concrete reader BLOCKER remains, plus the previously reported network access block.** Local app deployment status does not establish live Manager SKU bindings or purchase-start behavior.

## Reader blocker reproduced

The actual `manager-supplier-fix-2026-10-04/src/lib/amb-catalog-repository.ts` reader rejects the deployed AMB `app/data.ts` with `Catálogo AMB não suportado: app/data.ts: estrutura do módulo alterada.` This occurs offline before any database/network operation in the strengthened runner.

Its expected module shape is `6f6011472e816fc636978100a4c4aeea6b5742cfd8921d75cd92a3bce8963766`; the current shape is `b6b38da97572b20bd63f651af003c06df804eff771a66400b7600a044082c2f8`. Removing only the optional `Product.fulfillment` type property in memory reproduces the old expected hash exactly. This establishes the cause without changing the application or bypassing reader validation. Diagnostic: `/private/tmp/amb-oct05-continuation/final-manager-reader-shape-diagnostic.json`.

Root must explicitly review/update the Manager reader's approved shape for this legitimate type addition and run its reader tests before retrying. This reviewer did not patch Manager application code or relax the reader.

## Runner fixes made

Only private runner/helper files were changed, after notifying root:

- Existing pending-slug bindings must be identical before any write; a conflicting binding now fails before UPDATE rather than only after mutation.
- The scanner must match all 482 local catalogue rows and the exact reviewed nine-file catalogue digest, not merely product counts. Local reader/runtime parity is checked first.
- All existing bridge fields, existing bindings and unrelated connector capabilities must survive unchanged. Only the 15 planned new bindings and normal scan state may be added.
- Native queries now require the AliExpress source provider and matching active SupplierProduct source identity.
- The single UPDATE retains the whole-capability JSONB compare-and-swap, adds active Store/repository/branch guards, and compares complete ordered native-variant and active-supplier snapshots in the same statement.
- Final readback checks Store identity/status/target, exact capabilities, native price/cost/stock/availability/attributes and active suppliers. Dry run also rejects concurrent capability changes.

The SQL remains parameterized. Zero matching rows abort rather than overwrite changed state. The native/supplier predicates describe the SQL statement's snapshot; subsequent changes are checked during readback, not promised impossible. The strengthened SQL was syntax-reviewed but **not executed against PostgreSQL/Neon** in this environment.

Private artifacts: `final-manager-release.mjs`, `final-manager-guards.mjs`, `review-final-manager-fixture.mjs`, and `final-manager-guard-fixture-results.json`, all under `/private/tmp/amb-oct05-continuation/`. The original runner is preserved as `final-manager-release-before-review.mjs`. `node --check` passed for the runner and helper.

## Offline fixture evidence

The real `scanAmbCatalog` implementation ran against a parsed-catalogue stub with the 482 actual local products. Historical saved capabilities contained 230 bindings; the fixture added the four later approved Elowyn bindings to model the parent's expected 234-binding starting state. It produced 249 bindings and used 226 saved native variant fixtures. This is constructed fixture state, not a new live database observation.

Fifteen rejection cases passed: conflicting existing binding, unapproved plan slug, SKU/color mismatch, changed catalogue row despite equal count, changed catalogue digest, dropped bridge setting, altered unrelated capability, replaced old binding, batch product left pending, changed Store status/owner/repo/branch, altered native cost, and inactive supplier. An offline predicate model rejected changed capabilities/status; it does not validate actual PostgreSQL concurrency behavior.

External requests: 0. Live writes: 0. The fixture receipt explicitly records the actual reader failure and makes no live-sale-readiness claim.

## Required final evidence

After the reader is corrected and normal access returns, root must run the actual dry run, independently review its live receipts, then run the authorized apply and exact readback. A current live Store/SKU/supplier receipt plus the requested live storefront/purchase-start verification is still needed before asserting that all 38 batch products are operational for sale. No supplier refresh or repricing is performed by this runner. Root owns application and deployment; no bypass of the network or approval restrictions was attempted.
