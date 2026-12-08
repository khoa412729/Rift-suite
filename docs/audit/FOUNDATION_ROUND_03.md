# Rift Suite Foundation Audit — Round 03 (RS-FA-003)

Date 2026-12-08. Main baseline 1e70b8b3987ff75a93f56480d4f406a31b94c6e5. Round 02 parent 72ddcb53f2a7a22585b5a81861a6d54a8969eb96. Test-only branch audit/foundation-round-01, Draft PR #1. No source, runtime, protected pins, existing workflows or release gate edits. No client validation.

## Executed scope
Harness commit 0c7bf2792d10da71c8b42fffaa4c9441b98741de. [Run 47993515587](https://github.com/khoa412729/Rift-suite/actions/runs/47993515587), compatibility job 147231184995. Actual native JS helpers loaded into isolated Node VM; exact single-line extraction for championStatsAt and Strategy RUNE_TREES; Python imports native Yi model, profile constructor and Core reader; R2 SHA256 checks against existing pins. No reimplementation of formulas. Internal functions are audit-only, not supported integration surfaces. All 29 original vectors preserved unchanged. JSON evidence is copied from actual AUDIT_VECTOR/AUDIT_COUNTS job logs, not manufactured. See round03_execution_evidence.json. Reproduce from full checkout: python docs/audit/harness/run.py /tmp/rift-compatibility-results.json. Compatibility job correctly exited 1.

| Domain | PASS | EXPECTED_DIFFERENCE | DIAGNOSTIC | FAIL | UNSUPPORTED |
|---|---:|---:|---:|---:|---:|
| Resistance | 6 | 1 | 0 | 0 | 0 |
| Damage packet | 4 | 0 | 0 | 0 | 0 |
| Growth | 3 | 0 | 0 | 0 | 0 |
| Attack speed | 4 | 1 | 0 | 0 | 0 |
| Critical | 0 | 1 | 0 | 0 | 0 |
| Shield | 1 | 0 | 1 | 0 | 0 |
| Timing | 0 | 0 | 1 | 0 | 1 |
| Validation | 2 | 1 | 0 | 0 | 0 |
| Knowledge | 0 | 0 | 1 | 1 | 0 |
| Total | 20 | 4 | 3 | 1 | 1 |

R01–R06 and D01–D04 match independent native numerical stages. R07 legacy Lab clamps negative resistance, Yi signed retains it (100 vs 133.3333 for raw 100 at -50). G02 AD 56.66 Lab vs 56.664 Yi, expected rounding. A01–A04 Lab uncapped AS is injected into Yi profile; validates adapter/cap, not independent growth computation. A05 legacy cap2.5 vs documented/extended 2.8 (configured speed 2.8); C01 legacy Yi crit1.75 vs documented/extended and Lab legacy valuation 2.0. S01 both absorb 50 and lose 10 HP; this demonstrates conservation in isolated scenario, **not** typed-first ordering (both pools exhausted, add discriminating partial-consumption vector later). S02 both expire shield before 40 damage at 1000ms, observed Lab without predeclared expected value => remains DIAGNOSTIC. T01 Lab event emitter reports 1.23s vs Yi 1234ms; injected time only, not scheduler parity. T02 no equivalent same-time scenario, UNSUPPORTED, not run in either engine. V01/V02 reject through Lab null and Yi ValueError; V03 expected level clamp/null/rejection. K01 exact-scope Core empty ledger read returns null canonical and false activation; Strategy admission not exercised. K02 FAIL as tracked HTML disagrees with declared provisional build expectation. No evidence promotion.

## FA-10 — tracked Laboratory artifact drift (P1 proposed)
Follow-up diagnostic commit 29aaffc8b8f1452b4f97db115545214afcb7af7b, [run 47993719585](https://github.com/khoa412729/Rift-suite/actions/runs/47993719585), job 147231863190 SUCCESS. Direct build in disposable CI checkout with Node22.16.0, TypeScript5.8.3 and Python3.13; read actual embedded RUNE_LAYOUT before and after:
- Tracked 965644 bytes, SHA256 5ffc496698c899e6cbfe488a977fae511305f4a4ba6ac5e99e5de073bdc10ec8, Nimbus Cloak Resolve row3, no provisional metadata.
- Fresh 968129 bytes, SHA256 2c347d7a22e2440bebba6f6349834ee1d0abed37b4a5881b941472d9195a5b36, Sorcery row3, USER_REPORTED, patch/region null. Source override realized; no client verification. Same fresh runtime hash appears in full Lab candidate QA job log.
- Byte equality false. K02 original FAIL retained. This is artifact synchronization drift, not proof of incorrect actual rune topology or that all differing bytes arise from Nimbus. Other differences not exhaustively diffed. Do not edit historical pinned layout or silently overwrite candidate. Proposed follow-up: full source-to-tracked artifact delta review; decide owner-approved candidate synchronization and preserve fresh QA identity. No release promotion.

## Regression evidence
Original four module workflow job definitions copied exactly into separate audit-only workflow, contents-read permission and branch/path trigger only; original files untouched. All four module tree IDs equal baseline. Compatibility job also ran git diff protected-path guard. Current status from run 47993515587 at report recording:
- quality (147231184577): completed, success.
- test (147231184968): completed, success.
- metadata (147231184982): completed, success.
- compatibility (147231184995): completed, failure.
- smoke (147231185112): in_progress, not yet concluded.
Core 126 tests OK; Core reference-only/rights/source transfer remain blocked. Yi 338 tests OK, strict decision BLOCKED. Lab consolidation, completion, manual stress, focused, finalization, inherited suites PASS; full candidate job success, release BLOCKED, fresh SHA above. Strategy still running when observed; no new PASS claimed. Prior baseline Strategy CI success remains separate. Regression run is candidate QA, not release certification. Artifact diagnostic success does not waive original compatibility failure.

## FA-01–FA-09 follow-through
FA-01 pin guard passes; rights/authority unchanged. FA-02 no snapshot recovery executed. FA-03 29 outcomes classified, executable harness available; 20 PASS, one known artifact discrepancy, four expected differences, three diagnostics, one unsupported. FA-04 event/time and shield boundary diagnostics; same-time ordering and full causal contract pending. FA-05 exact scope and rune provenance checks; artifact drift identified, Strategy claim admission untested. FA-06 client observations still absent; no empirical proof. FA-07 audit-only CI and report; no Suite release gate. FA-08 protected fixtures retained. FA-09 external settings/rights not adjudicated.

## Next recommended checkpoint
Round 04: artifact drift review and targeted compatibility hardening. Add discriminating shield order tests, define same-time scheduler fixture with explicitly supported boundaries, distinguish R2 stats and native runtime overlays, scope-check Strategy admission, assess fresh candidate synchronization separately with owner approval. Snapshot recovery remains separate authorized workstream. No production activation, pins or release gate changes. Round 03 executable run complete with findings; regression statuses explicitly recorded, not blanket acceptance.
