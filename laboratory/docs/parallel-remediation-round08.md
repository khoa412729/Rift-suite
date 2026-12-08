# Round 08 — final acceptance decision

> Historical CI and artifact references resolve to the preserved Rift Suite evidence archive; run IDs and original source commits retain their original provenance. For current CI use [Suite Actions](https://github.com/khoa412729/Rift-suite/actions). To locate any recorded artifact or run ID, see the [archive index](https://github.com/khoa412729/Rift-suite/blob/main/migration/LEGACY_EVIDENCE_INDEX.md).

**Internal candidate handoff: ACCEPTED. Official release: BLOCKED.** This is a documentation and generated standalone synchronization checkpoint, not completion of the strict v1.1 milestone. Do not merge, tag an official release, deploy or begin v1.2 without the required acceptance and explicit transition.

## Verified evidence

- Source commit: `9c25d430e44b1a13106d0ef7e4378056ac8b0520`; [CI 46447566027](https://github.com/khoa412729/Rift-suite/tree/archive/migration-evidence-20261208T025044Z/laboratory/workflow-runs/46447566027) completed SUCCESS. Candidate artifact [15393440533](https://github.com/khoa412729/Rift-suite/blob/archive/migration-evidence-20261208T025044Z/laboratory/artifacts/15393440533-rift-laboratory-candidate.zip); quality-evidence artifact 15391729554.
- Inner candidate ZIP SHA-256 `88c679d2180f836b09fd8dd428299c8478dbf4ddf4ab90827177310283f109f0`; CRC and exact unique archive membership verified; 191/191 manifest-listed files match byte counts and SHA-256.
- Runtime SHA-256 `5ffc496698c899e6cbfe488a977fae511305f4a4ba6ac5e99e5de073bdc10ec8`; 965644 bytes; Git blob `e5803f1bf4adf12099f7f10b89a70b32d36d532d`. Reconstructed tracked standalone from source and verified the exact Git blob against extracted CI runtime before commit.
- All 63 recorded build/QA input hashes and six pinned input hashes independently matched; all recorded suite logs/evidence and policy/rebuild log hashes matched. Build reproducible; package PASS.
- Six mandatory suites PASS (focused, consolidation, completion, manual_stress, finalization, inherited), build/package PASS. Gate policy 25/25 from prior local run; CI policy control PASS. Finalization CI 108 assertions PASS; actual offline Chromium file:// workflow PASS, no HTTP requests or page errors. Limited control naming checks are not full accessibility certification.
- Acceptance matrix 120 scenarios / 240 builds: 232 partial, eight validation rejects, zero unavailable, 2230 outgoing packets. Separate integration stress matrix 144 A/B scenarios / 288 partial builds, 3312 assertions, 3117 result rows, 11405 explicit causal reference checks, 91 target kills, 96 player deaths. Neither matrix certifies client accuracy.
- Coverage remains 143 catalog champions, 35 structured champions, 125 action variants, 175 items, 52 runes, zero certified full rotations. Core R2 / Ranked 7.3g unchanged.

## Requirement decisions (canonical caps retained)

| Requirement | Decision | Evidence / remaining acceptance gap |
|---|---|---|
| UX | PASS | Focused primary workflow. No formal user study claimed. |
| SESSION | PASS | Independent A/B, session isolation, swap, stale result and stress. |
| STATS | PARTIAL | Shared inventory and opening/defense/resistance phases; conditional/missing stat and legacy valuation semantics remain. |
| PICKERS | PARTIAL | Functional search and validation; monograms, licensed offline assets and rune placement remain unresolved. |
| PRESETS | PARTIAL | Capability-gated workflow, manual stress; advanced action configuration and original Combo visual asset gap remain. |
| RESULTS | PARTIAL | Recorded row/dispatch/causal integrity and Darius/Brand application ancestry pass; unrecorded producers and incomplete taxonomy remain. |
| CONTEXT | PASS | Roster context and independent primary workspace. |
| ARCH | PARTIAL | 28 owned declarations and explicit inventory-policy boundary; global and transitive compatibility dependencies remain. |
| QA | PARTIAL | Actual Chromium file-origin now verified in this CI, superseding that specific historical gap; native devices, full accessibility and client measurements not verified. |
| PACKAGE | PASS | Reproducibility, CRC, unique membership, SHA-256 and standalone equality. |

The checked-in registry retains its historical QA reason text, including file-origin; this report reconciles that subcriterion without changing the cap. Four PASS / six PARTIAL, no failed mandatory suite. The result is not release eligibility.

## Release debt decisions and concrete residual work

| Debt | Disposition | Concrete remaining condition |
|---|---|---|
| TD-10 | OPEN | `labResolveInventoryR3` still calls `legacyInventoryPolicy` in engine_part2.js; the latter binds NAMES, RESTRICT_GROUPS, roles and arch. The architecture report explicitly excludes transitive isolation. Remove or explicitly isolate remaining runtime global dependencies and verify dependency boundaries, not just ownership counts. |
| TD-14 | OPEN | `valuationContext6` / `metrics6` remain legacy adapters using lab6 defaults; legacy static valuation and timed conditional combat have intentionally different semantics. Complete explicit policy/provenance and missing-stat audit across reachable paths with parity and no double counting; do not silently replace historical assumptions with unverified game formulas. |
| TD-15 | OPEN | `r7Tick` (Twitch Deadly Venom) still calls the generic periodic dispatcher without producer-side application identity; other proc sub-effects also remain. Trace from actual producer mutations, preserve refresh/stack ancestry and normalize remaining event taxonomy. Recorded link integrity is not exhaustive causality. |
| TD-25 | OPEN | Four release debts, six partial caps and four external blockers persist. Close only on the canonical strict gate with all required evidence, not allow-blocked CI. |

Five other nonblocking open debts remain TD-09, TD-11, TD-18, TD-19, TD-24. Do not recategorize them to inflate closure. External statuses stay BLOCKED: EXT-ASSETS (actual rights/bytes), EXT-RUNES (7.3g client rune evidence), EXT-NATIVE (physical devices), EXT-CLIENT (actual matched measurements). Intake and capture tools ready; no fabricated evidence.

## Handoff and stopping rule

The planned Round 01–08 candidate consolidation sequence is complete at internal handoff scope. Generic extraction/audit/stress-only rounds stop here; only targeted changes that resolve a concrete residual criterion or a reproduced defect justify new work. Candidate may be opened locally for research with the existing explicit partial-model limitations. Any later scope change, blocker closure or milestone transition requires the repository contract and actual evidence; no cap, pin, coverage or registry change here. New documentation/standalone commit still requires fresh CI; Round 07 evidence is explicitly bound to the earlier source commit and verified runtime, not falsely labeled as a new run.
