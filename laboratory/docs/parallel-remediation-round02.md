# Parallel remediation — round 02

> Historical CI and artifact references resolve to the preserved Rift Suite evidence archive; run IDs and original source commits retain their original provenance. For current CI use [Suite Actions](https://github.com/khoa412729/Rift-suite/actions). To locate any recorded artifact or run ID, see the [archive index](https://github.com/khoa412729/Rift-suite/blob/main/migration/LEGACY_EVIDENCE_INDEX.md).

Baseline `24c8f141421e4bc3fcdc2727995d26ec155d6daf`, [CI 46429837683](https://github.com/khoa412729/Rift-suite/tree/archive/migration-evidence-20261208T025044Z/laboratory/workflow-runs/46429837683) SUCCESS, candidate 15383987505. Baseline runtime SHA-256 f28d7c128c03d27b8283edee38bb7307eb4687f05f46ba50db48ce156bb2d612. Downloaded exact candidate and used its runtime for differential tests.

| Workstream | Round 02 evidence | Open acceptance gap |
|---|---|---|
| TD-14 | Shared tenacity and heal/shield multiplier phases; 576 combinations exactly preserve legacy calculation and .4 HP boundary. | Remaining stat semantics and conditional paths. |
| TD-15 | Audit typed raw causal references, prior native ordering, stack continuity, persistent identity, shield and CC references. Four malformed ancestry fixtures fail, valid fixture passes; existing 32 action graph and 36 stat graph cases also run the auditor. | Missing/unsupported event ancestry and taxonomy; no complete graph claim. |
| TD-10 | Move lab inventory entry points into combat_inventory.js; module ownership checks extended from seven to eleven functions. | Global/transitive dependency isolation and remaining monolith. |
| TD-25 | Exact expected requirement, debt and external IDs; reject duplicates, missing external registry and invalid status. 13 policy tests PASS. | All existing acceptance caps and blockers remain. |
| EXT-ASSETS | Structured intake for catalog identity, source, rightsholder, permission, redistribution, asset hash and attribution. | Verify actual permission and asset bytes; no new pack. |
| EXT-RUNES | Structured patch/region/tree/row and editor/saved-page captures. | Actual 7.3g game client evidence and authorized pin migration. |
| EXT-NATIVE | Reuse full delivery audit for each installed engine, including A/B, export and control naming; Chromium 12 checks PASS, file:// blocked locally by admin policy. | Firefox/WebKit not installed, physical devices untested. |
| EXT-CLIENT | Structured intake binds fixture, runtime and matched config hashes, capture and at least three observation records. | Real measurements and reviewed tolerances; no new observed data. |

Local build PASS. Runtime SHA-256 `4d7110b19c3b8fcb093245bd14ce186c6ab64ea28332ee5d202d4eaede4316ea`. Differential equality 240/240 full results against verified round 01 candidate, all partial; finalization 99/99 (local file-origin blocked), policy 13/13, intake self-test 5/5 synthetic policy checks. Three existing model-only calibration cases rerun. No formulas, pinned data, coverage or status caps intentionally changed. Fresh full CI required. Tracked standalone remains previous accepted candidate until verified synchronization.

## External evidence workflow

Build first. Run `python dev/qa_external.py --out external-evidence.json` for installed-engine observations. Run `python dev/qa_external_intake.py --template intake.json` to create blank capture records; fill only actual evidence, then run `python dev/qa_external_intake.py --input intake.json`. Return 2 for incomplete records; READY_FOR_HUMAN_REVIEW means fields are structurally present only. The tool does not verify authenticity, actual file bytes, permission, measurements, pass/fail on a physical device, or correct rune placement. A structurally complete record with a negative observed check is still a failed observation, not acceptance. Review actual captures, permissions and measurements separately. No gate status changes. The source conflict and rights review in Round 01 remain applicable; no new verification claimed.

No debt closure or official release. Keep all eight workstreams open; proceed only with concrete acceptance work.
