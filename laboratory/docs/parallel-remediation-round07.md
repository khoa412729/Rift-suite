# Remediation round 07 — integration and stress testing

> Historical evidence is preserved in Rift Suite. Original run IDs and source commits retain their provenance. See the [legacy evidence index](https://github.com/khoa412729/Rift-suite/blob/main/migration/LEGACY_EVIDENCE_INDEX.md) for artifact lookup and [Suite Actions](https://github.com/khoa412729/Rift-suite/actions) for current CI.

Baseline `d252a75dc7415d9458bca9115c524292994d1d2b`, [CI 46446224555](https://github.com/khoa412729/Rift-suite/tree/archive/migration-evidence-20261208T025044Z/laboratory/workflow-runs/46446224555) SUCCESS. Downloaded candidate 15392890451; verified CRC, exact archive membership and 189 manifest SHA-256/byte counts. Strict gate BLOCKED.

## Mandatory cross-subsystem stress

Added `dev/stress_integration.js` to the existing finalization suite. 12 champions × 4 item/rune packs × 3 target/defense contexts = 144 A/B scenarios, 288 build outcomes. Covers auto/mixed actions, manual requests, signed target resistance, item/rune overlays, incoming CC, target death and player death. Scope is deterministic partial-model testing, not game-client calibration. The initial fixture used Spirit Visage, which has no pinned price; replaced it with priced Warmog's Armor rather than modifying Core or weakening validation.

Local results: 288/288 modeled partial results, 3,117 packet/other result rows, 11,405 explicit causal reference checks, 91 target kills, 96 player deaths; 3,312 assertions. Repeatability, A/B swapping and session isolation, inventory snapshot parity and stat conservation, trace-off full result equality, causal auditing, damage/effective bounds, defense bounds and manual terminal outcomes all passed. Finalization 107/107; gate policy 25/25. No engine regression found within tested scope, so no speculative engine changes. Runtime remains byte-identical to the verified Round 06 candidate (SHA-256 `5ffc496698c899e6cbfe488a977fae511305f4a4ba6ac5e99e5de073bdc10ec8`). Local file origin blocked by browser policy; offline workflow fallback passed. Fresh full CI pending.

## Round 08 acceptance checklist

| Workstream | Evidence advanced by stress | Residual acceptance decision |
|---|---|---|
| TD-10 | 144 repeatable sessions and A/B reversals preserve independent results | Explicitly assess remaining global/transitive dependencies and compatibility boundaries; no isolation claim beyond tested scope. |
| TD-14 | 288 inventory comparisons, contribution conservation and finite damage/defense checks | Assess remaining conditional/missing stat paths and legacy valuation semantics against STATS requirement; no client calibration claim. |
| TD-15 | 288 trace audits and trace-off parity, 11,405 causal reference checks | Review unrecorded producer ancestry and taxonomy; recorded reference integrity alone does not certify completeness. |
| TD-25 | Stress matrix is now mandatory through finalization suite and included in its runtime-bound evidence | Reconcile all requirement caps, blocker registry, current candidate hash, build/package and delivery evidence. |

Baseline gate has four PASS requirements (UX, SESSION, CONTEXT, PACKAGE), six PARTIAL (STATS, PICKERS, PRESETS, RESULTS, ARCH, QA). Four release debts remain open; four external blockers remain BLOCKED pending actual evidence. Round 08 must record a per-criterion decision and synchronize only a verified candidate; do not close debt or alter caps without evidence. No merge, tag, release or v1.2 transition. No pins or coverage changes.
