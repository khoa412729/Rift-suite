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
