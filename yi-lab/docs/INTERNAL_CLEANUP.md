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
