# Yi Lab internal redundancy cleanup — 2026-12-11

Baseline: `bf2d35d1bf2e99e383695742121fcfdaf1715f45`. Scope: Yi Lab only; behavior-preserving refactor after the three R2 projection removals and M5 v0.2. No simulation policy, model constants, Core receipt, patch pin, quality gate, HTML or other-module change.

## Decisions and regression

- MERGE: scenario and optimizer canonical JSON/SHA-256 into serialization.py; preserve UTF-8 non-ASCII serialization and historical review ASCII-escaped digest. Keep existing import surfaces. Candidate IDs remain untouched (different identity contract).
- MERGE: intake and review observation condition keys; preserve review's compact encoding and equivalent intake grouping; retain separate evidence validation and review decisions.
- MERGE: finite number validation into mechanics; keep combat.finite import compatibility and nonnegative guard.
- REPLACE: load_metadata delegates to load_inventory; no new cache and pin validation unchanged.
- KEEP: pinned historical data adapter, model constants, scenario/legacy interfaces, timed vs untimed rollback boundaries, source receipts, evidence and regression fixtures. Distinct behavior or provenance is not redundancy.
- DEFER: isolated Core worker hash implementation (separate execution boundary), broader combat/timing dedup and legacy removal until semantic equivalence and consumer usage are proven. No claim of exhaustive redundancy elimination.

Added tests for identity parity including Unicode, invalid numbers, review grouping, import compatibility and metadata delegation. Native CI required on exact candidate; local native execution unavailable via GitHub connector. Rollback: revert this commit only.

## Follow-up — combat/timing and documentation

Baseline `608666bc9cd976cde4fb6b097ae581d3ca1554bc`: all four workflows PASS (Yi 48783396415, Core 48783396364, Lab 48783396341, Strategy 48783396326).

- MERGE: shared buff-kind list across combat validation, application and timing zones. Preserve profile gates, error messages and independent runtime checks.
- MERGE: 7 identical optional-self recipient lookups into Combat._recipient; preserve lookup errors and each caller's distinct checks.
- MERGE: periodic schedule input bounds and tick consumption; preserve damage/heal order, expiry, trace names and payloads. Deduplicate DOT defeated-recipient check and cancellation trace; when target is None the recipient is self, so the previous extra target-is-not-None condition is redundant.
- REPLACE: chronological README (7808 characters) with a current navigation index (3889 characters). Detailed milestone docs, evidence and Git history retained. No removal of research files or compatibility interfaces.
- KEEP: distinct timed and combat transaction scopes, explicit model constants, version-specific source references, and generic interaction fixtures. Do not deduplicate by superficially matching coefficient values or change model assumptions.

Native regression includes existing periodic order, partition, failure rollback, zone/guard and historical parity tests plus new helper and mixed schedule checks. No local native execution available through connector; CI required. Revert follow-up commit only to roll back.

## Follow-up — model invariants and historical research projections

Baseline `7bfb689abcebc1e9e1f5ab2a7a5ff702fe945a0c`. Yi Lab and Core CI observed PASS; other baseline workflows not complete at initial readback.

- MERGE: Q mark count and repeat-hit weight shared by cast, validation and extended formula; keep exact arithmetic paths (do not switch summation to multiplication). W channel/tick/guard invariants now owned by mechanics and shared with combat validation. Guard and heal tick remain independent constants despite equal historical duration. No change in model parameters.
- MERGE: conditional experiment reads reference/model patch labels from the Core bridge. Versioned provenance labels and independent historical source pin/evidence guards remain explicit.
- REPLACE: research summary and mapping report reuse a single validated index instead of validating/indexing the same data twice per request. Public rows/mapping APIs still validate independently, and no persistent cache. No expansion or deletion of deferred champion evidence.
- KEEP: source-version-specific coefficients, model hypotheses, isolated Core worker, historical adapters and compatibility APIs; not proven redundant. Migration of historical physics to latest documentary inputs is a separate model-change task, not a cleanup. No runtime admission, pin, scoring or release changes.

Regression checks cover constants, original formula arithmetic, W event schedule, index call count and report parity. Native CI required; connector cannot execute local Python. Revert this commit only for rollback.

## Follow-up — API and report review, bounded cleanup acceptance candidate

Baseline `e59c8a72b248fc18326372ecb84e4c6afebf6637`, all four exact CI workflows PASS: Yi 48785746446, Core 48785746435, Laboratory 48785746429, Strategy 48785746423.

Reviewed the 21 Python modules in yilab and targeted regression consumers. Inventory, champion research and capability mapping are historical research tools, not another current factual catalog. Keep their distinct outputs and stable candidate IDs. Champion-only reports now skip generating discarded item/rune candidates (3,405 of 10,630 rows at the inherited denominator), and inventory/research/mapping summaries aggregate in one pass without retaining candidate lists. Default export order, IDs and schema unchanged. Historical R2 pack reads now share a single verified read function; retain the independent knowledge pin and stat adapter. Remove one unused Counter import. Correct stale catalog path and label superseded milestone status; preserve evidence and historical docs rather than deleting them.

Final disposition for the reviewed scope:
- DELETE completed earlier: three persisted R2 projections; Yi HTML retired (not tracked at the migration baseline).
- MERGE/REPLACE: shared serialization, review keys, numeric checks, recipient lookup, buff kinds, periodic scheduling, Q/W invariants, research indexing and streaming aggregates, pinned pack read, README index.
- KEEP: stats.inherited_stat is used by calibration and tested; load_items is used by optimizer tests; load_inventory, load_catalog, load_stats, verify_sources and pin checks support current regression or historical provenance. Existing import compatibility aliases are not new implementations. Public SimulationSession/run_scenario and low-level mutable APIs support separate scopes and tests. Generic fixtures, curated questions, mapping rules, source receipts, evidence ledgers, conditional source bridge and model constants serve distinct purposes. Do not remove or rewrite evidence to reduce counts. No current 7.3h model migration, no inter-champion expansion.
- LIMIT: source-level review and targeted consumer checks, not a whole-repository dynamic call graph, exhaustive semantic equivalence proof, or zero-redundancy certificate. No blanket deletion of undocumented external consumers. The isolated Core subprocess is retained; avoid merging runtime/patch contracts merely because their outputs look alike.

Native tests required on candidate. New tests check exact default candidate identity/order, filtered report equality, aggregation counts and pinned read routing. No local execution through connector. Rollback: revert candidate commit only. No changes outside yi-lab, pins, numerical model, scoring or release gates.

## Bounded cleanup acceptance — 2026-12-11

Exact implementation checkpoint: `513401f81e2e87c83957c2902d97191cec9176af`. Yi Lab technical cleanup **PASS (reviewed scope)**. Suite-wide four-workflow checkpoint: **PENDING** at readback.

| Workflow | Exact run | Observed result |
|---|---|---|
| Suite Yi Lab QA | [48790382337](https://github.com/khoa412729/Rift-suite/actions/runs/48790382337) | SUCCESS |
| Suite core QA | [48790382339](https://github.com/khoa412729/Rift-suite/actions/runs/48790382339) | SUCCESS |
| Suite laboratory QA | [48790382399](https://github.com/khoa412729/Rift-suite/actions/runs/48790382399) | SUCCESS |
| Suite strategy QA | [48790382378](https://github.com/khoa412729/Rift-suite/actions/runs/48790382378) | IN_PROGRESS |

Verified Yi Lab job steps: original R2 pin integrity, native unit test discovery, historical inventory, candidate quality report, client intake and review, both scenario examples, calibration, initial acceptance checklist, champion research, capability mapping and mechanism fixtures. All completed successfully. The candidate quality report permits existing blockers; strict release remains BLOCKED. No real client verification, source admission, new patch model, or release certification.

Disposition: close the Yi-only redundancy implementation batch within the reviewed scope; retain historical models, adapters, compatibility and evidence with explicit ownership. Do not repeat speculative broad cleanup or delete protected history. Reopen only for a concrete duplicate, regression or separately authorized model migration. Do not certify Suite-wide four-workflow PASS until the outstanding exact Strategy workflow completes successfully; a failure requires investigation before further implementation. The receipt is documentation-only, not a new tested implementation checkpoint. No local test execution was performed. Next product work: bounded Yi-only model extension with Core provenance, keeping unresolved mechanics and version boundaries explicit.

Final exact checkpoint readback: implementation `513401f81e2e87c83957c2902d97191cec9176af` Strategy run 48790382378 completed SUCCESS; all four workflows PASS. Documentation receipt `71f1ff63471761cada610896bedd396e950f8f90` also PASS all four (Yi 48790928109, Core 48790928122, Laboratory 48790928095, Strategy 48790928105). Bounded cleanup closed; no zero-redundancy or release claim.
