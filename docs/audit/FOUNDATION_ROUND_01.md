# Rift Suite Foundation Audit — Round 01 (RS-FA-001)

Date: 2026-12-08 (Asia/Ho_Chi_Minh). Scope: static source/data/architecture/dependency inventory and existing CI evidence review, not independent test execution, game validation, or release acceptance.
Audited main: `1e70b8b3987ff75a93f56480d4f406a31b94c6e5`; tree `87d4d553eaac2200217ab2adb0dc130627298d2f`. All relative source paths below refer to that baseline unless explicitly historical. No runtime, baseline, workflow, release gate, or historical provenance changes authorized by this audit.

## 1. Inventory

Git recursive tree returned complete (not truncated). Counts include tracked documentation, test artifacts, fixtures and generated outputs; not SLOC or full history size.

| Area | Files | Logical blob bytes | Authoritative source / build |
|---|---:|---:|---|
| Core | 66 | 671209 | core/tools, knowledge, baseline, integration, evidence, sources; Python reference reader/builder |
| Laboratory | 197 | 13244750 | laboratory/dev/build.py, ordered JS engine and ResearchAPI, quality registries |
| Strategy | 172 | 14483019 | strategy/v1c/src, layout.json, research authoring JSON, build.py |
| Yi Lab | 96 | 688026 | yi-lab/yilab, data, tests, quality; Python scenario runner |
| Infrastructure/root/migration | 32 | 455652 | .github/workflows, migration, README, AGENTS |
| Total | 563 | 29542656 | Git tree logical size, not compressed repository size |

Exact duplicate blobs account for 2,601,486 logical bytes beyond first occurrence. This includes intentional regression fixtures, repeated status/log files, identical documentation and a migration workflow copy. Git already deduplicates identical blobs in object storage; this is not a disk savings estimate. Do not delete protected fixtures. R2 originals:
- laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json: blob d598bc6e42be09d8cea9180dc71e65e4395b72d9, 945599 bytes; identical to laboratory/qa/regression copy.
- laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json: blob daeb85e3e815c2e2d6a00bb7e3261c692064c8ee, 550916 bytes; identical to regression original, champion_test and runtime_test copies.
- strategy/baseline/Rift_Strat_Data_Pack_7_3g_v11_0_1.json: distinct blob e3127d117c82d23dbe554220af50fb72b3095017; do not assume equivalent schema or values.
- Yi Lab has local derived catalog, champion metadata, research, mechanism fixtures/map and yi_stats.json; stats cite the R2 pack pin. A pin match does not prove all derived fields equal upstream.
- Strategy and Laboratory both contain embedded Foundation data and local execution/decision overlays; independent authoring responsibilities are not fully reconciled. Embedded data is not proven byte-identical across engines.

## 2. Module boundaries and dependency map

| Module | Actual boundaries observed | Dependencies / constraints |
|---|---|---|
| Core | tools/r2_local_reader.py reads and checks byte length/SHA256 without write/network; tools/reference_reader.py verifies externally supplied bundle digest and entry hashes, exact patch/region/mode query returns canonical_value=None and runtime_activation_allowed=False; knowledge/contract.json draft typed claims | Reads Laboratory R2 in place in Suite CI; raw redistribution blocked; consumer contract pilot only |
| Laboratory | dev/build.py concatenates 16 ordered JS components, freezes FOUNDATION, constructs LAB_IDENTITY and embeds local research audit/rune layout; pruning and generated standalone HTML; dev/research_api.js exposes calculate/simulate/compare/config/ledger/auditLedger/metrics etc., schema 3 | Python, Node, TypeScript, browser QA; legacy globals/overlays remain, engine_part2 225154 bytes and engine_part3 540121 bytes; no Strategy runtime import |
| Strategy | v1c/layout.json orders nine JS files in classic-script blocks; build.py injects validated research and checks artifact boundary; core_engine.js handles team solve, counter/synergy, item/rune legality and embedded Foundation; separate app decision and knowledge | Python build, JS offline runtime, browser QA, frozen v1b and migration/read_checkpoint.py historical regression fixtures; save schema 91; no simulator/runtime import |
| Yi Lab | mechanics.YiState -> combat.Combat -> timing.TimedCombat -> scenario.SimulationSession/run_scenario; detached data, atomic timestamped actions, input/result hashes, client review and calibration | Python 3.11+, no external runtime dependencies per README; local R2 pins checked by Suite CI; low-level mutable interfaces compatibility-only; scenario output explicitly client_verified=False |

No shared engine or cross-module runtime activation established. Core and Yi Lab CI push filters include laboratory/core/**; Strategy has historical fixture dependencies, not a demonstrated direct Core runtime dependency. Root workflows are active; nested legacy module workflow definitions remain historical/non-root. Review trigger coverage before introducing shared contracts. Module AGENTS boundaries require owner-approved cross-module scope and no silent changes.

## 3. Recovered snapshot pilot evidence (historical, not fresh execution)

Preserved branch: legacy/original/laboratory/develop/core-snapshot-pilot, head 145d6fd2bbdbd1886d45054ab9a6f68c50735e2d. Original implementation e003f6eb7394d3ea06a632794c8c4cf75803fa3c adds core_projection.cjs, qa_core_projection.cjs, projection delta/audit, modifies engine_part2 and build script. Its design reconstructs original engine blob bfde303ed8bc73870126b500be36f018fb543b6d from pinned R2 + explicit local legacy delta, not new canonical gameplay facts; later engine overlays remain.
Historical document: [CORE_SNAPSHOT_PILOT.md](https://github.com/khoa412729/Rift-suite/blob/145d6fd2bbdbd1886d45054ab9a6f68c50735e2d/docs/migration/CORE_SNAPSHOT_PILOT.md).
Archive commit: 6bb27ab33618c8b824a0c03b9dd3eac4d3fd48e9. Directly inspected jobs-attempt-1.json at:
- [46469601706](https://github.com/khoa412729/Rift-suite/blob/6bb27ab33618c8b824a0c03b9dd3eac4d3fd48e9/laboratory/workflow-runs/46469601706/jobs-attempt-1.json), e003f6e, projection job success, projection, policy and comparison steps success. Historical document records 10 projection and 7 policy assertions and byte-equivalent primary/compat output hashes 5aee0a80e6d5cbaf0baaa67113a36e35133ee2fd8abf4a0ad9e66cc712275d32 and d3445956c6b6fc5340a52e5b09176bd0426df60fb66607e19d3ab516dda432d5.
- [46469791522](https://github.com/khoa412729/Rift-suite/blob/6bb27ab33618c8b824a0c03b9dd3eac4d3fd48e9/laboratory/workflow-runs/46469791522/jobs-attempt-1.json), 145d6fd, projection job success again.
- [46469791701](https://github.com/khoa412729/Rift-suite/blob/6bb27ab33618c8b824a0c03b9dd3eac4d3fd48e9/laboratory/workflow-runs/46469791701/jobs-attempt-1.json), 145d6fd, full candidate quality and artifact upload steps success; release-eligibility and deliver jobs skipped.
- [46469967289](https://github.com/khoa412729/Rift-suite/blob/6bb27ab33618c8b824a0c03b9dd3eac4d3fd48e9/core/workflow-runs/46469967289/jobs-attempt-1.json), cf678800dcc20202cc947c86c902a5b8fef3f04a, Core metadata, snapshot contract check and reference artifact steps success.

Core snapshot contract still says full_lab_quality=PENDING; recovered candidate job success resolves uncertainty about whether job executed, NOT strict gate or current-main parity. Binary ZIP content not independently extracted in this audit. No edits to contract/gate. Source rights BLOCKED, canonical transfer NOT_COMPLETED, runtime approval PENDING, rollback NOT_RUN remain authoritative. Restore pilot in a scoped branch only after approval, compare current-main baseline and generated outputs anew. Strategy/Yi runtime activation remains unapproved.

## 4. Mechanics compatibility and reuse

Direct code comparison: laboratory/dev/combat_stats.js dmgFactor6/resist10b/resolveResistancePair and yi-lab/yilab/combat.py resistance_multiplier/effective_resistance both implement signed resistance multiplier (positive 100/(100+r); negative 2-100/(100-r)), preserve negative resistance under signed policy, clamp penetration of nonnegative resistance at zero. Lab legacy static valuation additionally clamps initial negative resistance. Lab percentage penetration 0..100, Yi fraction 0..1. Example (synthetic, computed from inspected formulas, not run in engines): armor 100, percent 30%/0.3, flat 10 => effective 60, raw 100 physical => 62.5 pre-shield; armor -50, signed => 133.333... raw 100; legacy clamp => 100. Treat invalid-domain policies and order of armor reduction, penetration, amplification, shields, and rounding as separate questions.
Lab event channel emits {id,t,kind,source,actionId,values} with t rounded to 2 decimals; scheduler/action references, causal ledger audit. Yi TimedCombat uses timestamped ms actions, transaction rollback and detached snapshots; result hashes from scenario. Never equate rounded Lab trace time with exact Yi time or conflate on-attack, on-hit and damage. Strategy capability claims and decision weights are not combat facts. Core evidence taxonomy (documented/inherited/observed/reproduced/inferred/disputed/unknown/synthetic) and Strategy E0–E4 require an explicit crosswalk, not automatic promotion. Yi generic mechanism mappings are hypotheses, not named-champion implementations.

Reuse candidates:
- First reuse Core provenance/exact-scope reader, immutable pin verification and pilot projection pattern without raw duplication.
- Reuse shared language-neutral identifiers, units, policy IDs, event/effect/trace envelope and synthetic golden vectors; adapters per runtime. Start with resistance/penetration, growth, attack-speed and damage packet; only expand after exact parity and explicit policy review. No forced JS/Python rewrite.
- Lab ResearchAPI and causal ledger are integration candidates; Yi supported scenario API and calibration/review protocol are candidates for test and evidence interchange. Do not expose legacy mutable APIs or force common public signatures.
- Keep Strategy decision model, scores, save and legal builds separate. Share only governed factual snapshots and reviewed evidence with explicit admission. Core remains target factual authority, not a simulator.
- Preserve all existing regression controls; add cross-module contract tests rather than treating old assertions as empirical truth.

## 5. QA and technical debt

All four Actions runs at audited SHA completed success:
[Core 47981330426](https://github.com/khoa412729/Rift-suite/actions/runs/47981330426), [Lab 47981330527](https://github.com/khoa412729/Rift-suite/actions/runs/47981330527), [Strategy 47981330415](https://github.com/khoa412729/Rift-suite/actions/runs/47981330415), [Yi 47981330534](https://github.com/khoa412729/Rift-suite/actions/runs/47981330534). Existing job metadata inspected, not rerun independently. Lab and Yi candidate QA use --allow-blocked; Strategy editorial reports not release gates. Core reference artifact not release. No claim of fresh strict pass.
- Core backlog 20: 8 done, 8 in progress, 3 blocked (RC-002/003 rights/raw copy; RC-018 client verification), 1 open (RC-011). Status reports 458 reference records, 19 sources, 242 fields, 119 target-patch records, zero exact Ranked Global matches, three reference conflict groups, zero experiments. Coverage and client evidence remain incomplete.
- Lab strict BLOCKED; TD-10 monolithic architecture (partially separated source), TD-14 unified stat pipeline, TD-15 unified event contract, TD-25 acceptance gates. EXT-ASSETS/RUNES/NATIVE/CLIENT. Coverage registry client_calibrated=false, full_rotation_certified=0. No change to gates.
- Strategy internal checkpoint: 6 PASS, 6 PARTIAL, 1 BLOCKED (physical-device compatibility); 143 x 16 roster cells; 587 verified conditional rules at recorded historical checkpoint, not empirical counter accuracy. Latest research batch pending in gate text, current CI not a gate promotion; remaining editorial hypotheses and evidence depth.
- Yi M2.7d: 12 registered software debts resolved within scope, B01-B04 blocked (formula, P/Q/E/R semantics, W defense and live traces), client_verified=0. Eleven measurement groups/39 initial conditions, not exhaustive. No calibration certification.
- Migration acceptance: external dependency clearance targeted only; credential cleanup owner reported not independently verified; settings/access review incomplete. No broad credential or security clearance.

## 6. Prioritized findings / proposed work (not approvals)

| ID | Priority | Finding / dependency | Next verification / acceptance |
|---|---|---|---|
| FA-01 | P0 | R2 factual authoring transfer and source rights unresolved; RC-002/003/020 | Maintain exact pins, assess field-level rights, distinguish read-in-place from transfer/distribution. Owner decision and original gates preserved |
| FA-02 | P1 | Pilot candidate evidence recovered; stale PENDING in contract | Reconcile evidence in documentation under approved scope, restore pilot on branch, verify current baseline parity and full candidate QA; no runtime activation until existing gates and approval |
| FA-03 | P1 | Unit and policy mismatch risk across Lab/Yi | Versioned test-only schema with explicit units, policies, invalid input, rounding and golden vectors; independently execute both engines and report divergence, no behavior changes |
| FA-04 | P1 | Event/trace and stat pipeline fragmentation; TD-10/14/15 | Inventory call graph and event semantics; test-only adapters using supported APIs, verify action/packet identities and time precision; no runtime refactor until separately scoped |
| FA-05 | P1 | Separate claim taxonomies and duplicated semantic knowledge | Crosswalk evidence types without promotion; exact patch/region/mode, source locator, claim identity, unknown/conflict and scope; preserve local decision and scenario assumptions |
| FA-06 | P0 | No adequate client calibration; RC-018, EXT-CLIENT, Yi B01-B04 | Reviewed native observations, evidence IDs and reproducible conditions; use Yi protocol as pilot, no fabricated evidence |
| FA-07 | P1 | Module-only QA and scattered status/backlog | Proposed Suite-level read-only status index, cross-module dependency/trigger map and candidate vs strict vs empirical reporting; no new release gate or weakening of existing ones |
| FA-08 | P2 | Duplicate fixtures/generated artifacts and stale docs | Classify generated/historical/authoritative paths; prove consumers and parity before moving or deleting; update status only with evidence |
| FA-09 | P1 | External integration/access settings unverified | Owner-side review of hooks/secrets/rulesets/clients; no secret disclosure; do not claim migration external clearance |

Suggested sequence: (1) review this audit; (2) Round 02 test-only contract inventory and pilot recovery plan, with separate authorization for execution changes; (3) run branch parity and adapters, reconcile evidence and policy; (4) governed source cutover only if gates permit; (5) client calibration and product refinement. FA-01 and FA-06 evidence tracks may proceed independently where authorized. No requirement to merge engines.

## 7. Audit acceptance and limitations

Round 01 completed a bounded static inventory of all four modules, Git tree counts/duplicate blobs, selected source and API inspection, dependency map, gate/debt readback, current workflow metadata and historical pilot job reconciliation. This is not exhaustive call-graph/reachability analysis, per-field data lineage, source rights adjudication, all-file semantic review, independent runtime test or client testing. Binary archive ZIP payloads not independently opened; recorded historical output hashes are documentary evidence plus successful comparison job, not rehashed here. External settings not independently verified. Baseline remains Ranked 7.3g/R2; no claim of current live patch. This report records proposed priorities and does not authorize implementation or change any release decision.
