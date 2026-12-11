# Migration & redundancy cleanup — 2026-12-11

Reviewed baseline `36dd5df931e7bcc9a7d3923866dffe245a49299a`, all four CI workflows PASS. Owner directs removal of obsolete copies and retirement of Yi Lab HTML until the model is ready.

## Single source boundaries

- Core is the active documentary source; use `python -m yilab.core_reference summary` and its entity/section/formula queries.
- Yi Lab owns simulation, optimizer, conditional assumptions, diagnostic evidence and regression tests, not a second current knowledge catalog.
- The old 7.3g model must remain reproducible until a replacement parameter/model contract is implemented. Its input is now read directly from the two exact inherited R2 blobs under laboratory/core. No source pin change, no fallback, no new persistent cache.

## Removed copies

| Former file | Old blob | Replacement |
|---|---|---|
| data/catalog.json | f45ba07ed94751d0e3ec2d44d7785af4b482ea33 | historical_r2.project_catalog |
| data/champion_metadata.json | dccf26b6700eeb7c47168fac63ef4f70593ac789 | historical_r2.project_metadata |
| data/yi_stats.json | bfaa054b064b797022a76604f9cfa865e7720f23 | historical_r2.project_stats |

Independent structural comparison at baseline: all 144 champion ability arrays, 175 item identity/category/status rows, 52 rune identities, full Yi knowledge record, 720 metadata rows (including five missing), and 8 stat groups plus growth exactly match the source projections. Prior blobs remain accessible through the reviewed Git commit for reproducibility; historical debt evidence references are not rewritten.

Optimizer loads both source blobs once per request, instead of repeatedly reading local stats/catalog snapshots. Calibration and legacy inventory/mapping use the same verified adapter. Historical CLI inventory remains compatible, not a current roster or evidence claim. Root CI pin verification now reads the projected catalog and triggers on Core changes; checks are not relaxed.

Retain Yi-specific curated champion questions, mechanism mapping, scenario fixtures, calibration records, evidence/quality gates and existing cross-champion regression tests (deferred research, not expansion). Do not delete upstream pins or rewrite Git history. No game mechanic formula is promoted from documentary evidence merely because the duplicate data files have been removed. Migration of the model to explicit 7.3h reference parameters and mechanism-specific conditional execution remains separate; old constants are scoped model assumptions, not latest facts. No Strategist scoring, Core runtime activation, release, main or other-module HTML changes.

## HTML retirement

No Yi Lab HTML was tracked in Suite at the baseline. The temporary v0.1 artifact is retired; no replacement or UI development until the owner requests it. Other Suite products' HTML files are out of scope.

Rollback: revert this cleanup commit only; restore the three historical projections from the prior tree, and retain all source/evidence history.

Cross-module QA correction: Core's consumer-demand projection now derives only champion/slot/name from the already verified R2 pack; its first-batch regression test invokes Yi Lab's actual read-in-place adapter. No ledger or receipt changes. The initial cleanup passed Yi Lab native QA but exposed five Core errors through two removed-file dependencies; these are corrected without restoring the snapshots.
