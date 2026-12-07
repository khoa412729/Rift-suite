# Rift Laboratory v1.1 — Finalization & Development Infrastructure

**Release gate: BLOCKED.** Candidate only, not final v1.1 certification. Core R2 and Ranked 7.3g preserved; no Strategist changes or new mechanic coverage.

## Implemented
- Machine-readable requirements (10), debt (25), source/provenance, generated roster/item/rune coverage, regression suite registry, immutable baseline pins and release gate. `python dev/quality_gate.py --allow-blocked` builds twice, runs tests, verifies fresh evidence and hashes, calculates release gate, packages and validates archive. Exit 0 on PASS (or opt-in BLOCKED candidate), 2 BLOCKED, 1 FAIL. Seven pure gate policy assertions passed. The full one-shot run was interrupted by tool execution limits; tests completed in staged invocations on the same runtime SHA. Staged evidence is explicitly identified, not presented as a successful one-shot run.
- Runtime: freeze audit metadata; retain keyboard focus after rerender, focus heading on route navigation, preserve Knowledge filters within route, add picker accessible names and visible focus; explicit packet-to-native ID, heal/shield category priority, explicit nulls for unavailable metrics. No changes to combat scheduler or canonical data.

## Current QA
| Suite | Result |
|---|---|
| Focused | 73/73, 240/240 parity, 360 scenarios / 15,240 stress assertions |
| Consolidation | 11/11 |
| Completion | 35/35 |
| Finalization | 11/11 |
| Manual stress | 286 cases, 242 partial, 44 blocked, 1,697 assertions |
| Inherited | 18/18 scripts (staged) |
| Defense-off | 160/160 |
| Release policy | 7/7 |
| Direct file origin | BLOCKED: ERR_BLOCKED_BY_ADMINISTRATOR |

Runtime SHA-256 `975bffb60de526d8a8c54c4cd995b55b64e8c1e5332ad62d762074b5115b80b6`; reproducible HTML size 897,327 bytes. Six immutable inputs matched pins. Coverage generated from current R9 regression and immutable audit; no new verified mechanics.

## Requirement gates
| ID | Gate | Status | Remaining |
|---|---|---|---|
| UX | Product UX | PASS | Primary workflow tested; formal user study not part of evidence |
| SESSION | Shared session | PASS | Shared session and independent builds |
| STATS | Live stats | PARTIAL | Legacy valuation and conditional/missing stat paths not fully unified |
| PICKERS | Pickers | PARTIAL | Monogram fallback; exact patch official assets and client legality remain blocked |
| PRESETS | Combat presets | PARTIAL | Capability-gated workflow tested; original Combo editor visual asset and advanced action configuration gaps remain. |
| RESULTS | Results | PARTIAL | Cross-stream causality and taxonomy incomplete |
| CONTEXT | Contextual settings | PASS | Roster context and independent UI |
| ARCH | Architecture | PARTIAL | Global compatibility and valuation adapters remain |
| QA | QA | PARTIAL | Native devices, full accessibility, file-origin and client verification unresolved |
| PACKAGE | Packaging | PASS | Reproducibility, SHA-256 and CRC |

## Remaining work
Unified conditional/legacy valuation, event taxonomy and complete causality, global legacy wrappers, CSS and rendering hygiene remain open. External evidence needed: official licensed assets, rune topology client verification, native Safari/iOS/Android and client measurements. Full accessibility audit not run. File-origin is freshly reproduced blocked. Do not infer coverage or accuracy from passing tests. Continue on this source; no v1.2 migration yet.

## Reproduction
Extract ZIP; read `README.md`; run `python dev/quality_gate.py --allow-blocked`. A long execution environment is needed; current gate decision is `qa/quality/release_gate.json`. Current registry coverage includes each roster and item/rune record. Historical reports and prior fixtures remain evidence only.
