# Rift Suite Foundation Audit — Round 02 (RS-FA-002)

Date 2026-12-08. Baseline `1e70b8b3987ff75a93f56480d4f406a31b94c6e5`; Round 01 report commit `61a6a4b2757f05e6b8bb8a49b5eef84e87a70cf7`. Main unchanged on entry; all four prior candidate CI runs green (47981330426 / 47981330527 / 47981330415 / 47981330534). This is a static audit plus synthetic test design; no engine invocation, source transfer, runtime/pin/gate changes or release approval. Prior report: FOUNDATION_ROUND_01.md.

## 1. Source inspection and cross-module contract map

| Domain | Core | Laboratory | Strategist | Yi Lab | Interop decision |
|---|---|---|---|---|---|
| Identity/scope | knowledge/contract.json: entity_id, domain, field, patch, region, mode | R2 names, LAB_IDENTITY and schema 3 | v1c/research/ontology.json champion names, signals, 16 fields, save 91 | scenario schema 1, exact game/patch/mode, name-keyed targets | Explicit alias map, preserve native identifiers; unresolved identity = unknown |
| Stats/growth | R2 local reader, typed claims | engine_part2.js championStatsAt rounds 2dp; clamps level to 1..15 | protected Foundation / decision metadata | stats.inherited_stat uses local yi_stats.json, unrounded, rejects level outside 1..15 | Units, provenance and rounding policy; no runtime default replacement |
| Resist/penetration | factual claims | combat_stats.js: resist10b, dmgFactor6, resolveResistancePair; pct 0..100, signed or legacy-clamp | qualitative durability only for comparison scope | combat.py: effective_resistance, resistance_multiplier, Modifiers fractions 0..1 | Signed parity subset; legacy negative clamp intentionally different; adapter validates ranges |
| Damage/amp | claim units/conditions | packet10b; resolveCombatDamage and prepareCombatDamage; conditional item/rune overlays | damage classification and decision weights, not damage packets | Damage, Target.receive, Modifiers and stack_modifiers | Compare explicit raw/pre-shield stages; keep conditional amp, true damage and overkill policies separate |
| Attack speed/crit | source references | attackSpeed10 uses base+ratio*(bonus+growth*weight+itemPct/100), pinned cap 3; legacy crit valuation 2 without IE | build legality/qualitative signals | effective_attack_speed consumes configured base attack_speed and adds R/ally effects, legacy cap2.5/crit1.75 vs documented/extended cap3/crit2 | No implicit base conversion; distinguish uncapped from capped and profile; explicit crit mode |
| Effects/defense | facts and unknowns | combat_defense.js: defense1047, typed shields first then expiry, 50ms scenario tick note, incoming before own actions | tactical capabilities, no numeric defense simulator | Combat/Target.receive; TimedCombat; typed shield first, expiry/name tie-break, physical/magic/true iteration | Match only equivalent cases; same-time order and shield tie-break diagnostic; no blanket parity |
| Time/events | evidence conditions | combat_scheduler.js; combat_events.js emit {id,t,kind,source,actionId,values}; t rounded 2dp, causal audit | decision context/window not event clock | Event time_ms and trace dicts; SimulationSession atomic commands | Preserve sequence, native precision, source IDs, parent links where present; no invented causality |
| Champion mechanisms | typed field claims | combat_champion_adapters, execution, onhit and resource policies | scoped evidence/conditional rules, decision scores | YiState P/Q/W/E/R, profile helpers, scenario policies, generic mapping | Not interchangeable; evidence-linked scenario adapters only |
| Legal build/runes | R2 catalog and source conflicts | build.py applies owner-reported Nimbus Cloak Sorcery row 3 provisional override; pinned source layout Resolve row 3 | core_engine.js RUNE_TREES Sorcery row 3; validateRunes | catalog and generic scenarios not legal loadout certifier | Separate catalog, topology, legality, execution and evidence; no automatic resolution |
| QA/calibration | evidence/review/reader | ResearchAPI and auditCombatLedger, candidate gate | deterministic build, ranking and editorial regressions | scenario hashes, observation/review/calibration (empty ledgers) | Shared envelopes/test cases, not unified release acceptance |

Directly checked pinned R2 pack data against yi-lab/data/yi_stats.json: all eight stat entries and 15 growth coefficients have matching values. R2 Yi AS record base=.679, ratio=.679, bonus=.18, growth=.018, source riot10_73, status baseline; cap=3. This is inherited data equality, not client truth or proof that current Lab runtime overlays preserve every field. Lab championStatsAt rounds to two decimals; Yi inherited_stat doesn't. Example level2 AD=56.664 vs Lab 56.66. Source of AS initial value in Yi is caller policy, not auto-derived from R2. Current Strategy Nimbus rule inspected; provisional Laboratory build correction documented in build.py; no fresh build or client check.

## 2. Proposed contract (draft, not active)

Use language-neutral data interchange, no cross-runtime import, no new factual authority. Every record has schema version, record type, stable fixture/claim ID, game, patch, mode, region (explicit unknown if not known), baseline/pin reference, provenance, model policy, source path, and limitations. Separate namespaces: factual claim, simulation parameter, strategic inference, synthetic test expectation, client observation and review. Model results never become factual claims automatically.

Numeric fields: finite JSON numbers, no NaN/Infinity/coercion; ratio fraction [0,1] for penetration/crit chance, attack speed in attacks/s, resistance/HP/AD/AP flat points, damage components physical/magic/true, integer ms for exact command timestamps, explicit time resolution for traces. Preserve lab raw seconds and rounded precision (0.01s), sequence even when equal timestamps; adapter must not invent sub-tick timestamps. Distinguish pre-resistance, post-resistance, post-reduction, absorbed, HP loss, prevented, overkill, effective heal and overheal. Never conflate packet, attack, cast, on_attack, on_hit, tick or kill. Explicit null means unknown/unsupported, not zero. Compare typed units and stages, policy and scope first. Reject mismatched patch/mode, malformed values and missing policy. Native invalid-input behavior remains unchanged.

Event proposal: run_id, event_id (native or deterministic adapter-local with provenance), sequence, time {value,unit,resolution,exact}, event_kind, source_id, actor_id, target_id, action_id/parent_event_id (nullable if unavailable), packet_kind, phase, values, policy_id, evidence_status, native_payload. Retain original native event order. No mandatory parent on old Yi events that do not carry a parent; do not reconstruct links by same timestamp. Do not use rounded Lab event times to assert ms-exact parity. Keep scheduler tick policies separate.

Evidence crosswalk: Core documented/publisher_announcement is source-scoped only; may map to Strategy E3 only after explicit review of exact mechanical claim and scope, never by label. Core inherited -> candidate E1 only when same provenance/scope; inferred -> candidate E2; observed/reproduced -> candidate E4 only with reviewed client record, scope and method; disputed/unknown -> unresolved/E0 or flagged conflict, not negative capability; synthetic -> test-only, no empirical level. Strategy E3/E4 labels and Yi model status do not auto-promote Core claims. Client ledgers and independent review remain mandatory. Core reference_reader returns canonical_value=null and runtime_activation_allowed=false; leave intact.

## 3. Historical pilot recovery plan (not executed)

Historical head 145d6fd2bbdbd1886d45054ab9a6f68c50735e2d; implementation e003f6eb7394d3ea06a632794c8c4cf75803fa3c; projection and full candidate job archived in Round 01. Read actual core_projection.cjs, qa_core_projection.cjs, quality/core_projection_audit.json and build.py from historical head. Projector checks R2 SHA256, patch, marker count, ordered structural delta, formatting fix and exact Git blob reconstruction. Historical audit initial embedded literal 189773 UTF-16 units, delta JSON 29985; shared items changed 88 of 147, 28 pinned-only. This is initial literal vs R2, not final runtime diff. Preserve overlays. Historical 10 projection assertions and 7 policy assertions; full candidate QA job succeeded but release eligibility/delivery skipped.

Blob comparison (old pilot -> current laboratory):
| File | Pilot | Current |
|---|---|---|
| engine_part1.js | 3918412b | 3918412b |
| engine_part2.js | 4129bb23 (template) | 79c21100 (current actual literal) |
| engine_part3.js | 0aef09f6 | 717adbf9 |
| build.py | 22335e68 | 0d55aea1 |
| research_api.js | 67940320 | c463035e |
| product.js | 8863a4da | b40dcb09 |
| quality/pins.json | 95d5ea1c | 95d5ea1c |
| R2 pack | daeb85e3 | daeb85e3 |
| R2 champion knowledge | d598bc6e | d598bc6e |

Old build concatenates three engine parts; current build 16 ordered components and newer rune override/product experience. Old reconstruction target bfde303ed8bc73870126b500be36f018fb543b6d != current engine_part2 blob 79c21100d444c2a2a3d5e26e5dec128f65abfd33. Current tree has no projection source/delta/test files. Thus blind cherry-pick/old build replacement is unsafe. Historical output hashes are historical, not current expected hashes.

Recovery sequence requiring separate approved execution scope:
1. Historical reproduction in isolated checkout: verify exact archived refs, original source hashes and candidate output hashes, preserve archive; record any missing evidence.
2. Build unmodified current Laboratory twice in isolated checkout using current toolchain; capture primary/compat SHA256, engine and model identity, actual candidate QA logs, exact strict status and protected pins. No update to checked-in HTML.
3. Generate new delta from pinned R2 and **current** initial literal only. Reuse projector algorithm/negative controls, not historical delta or hash. New expected source blob must equal current engine_part2; keep current 16-component order, overlays, provisional rune correction, product and pruning unchanged. Validate marker uniqueness, hash mismatch, malformed delta, formatting semantics.
4. Compare current and proposed builds byte-for-byte (both outputs and identity), run full candidate QA with existing gates, verify no runtime behavior or external network change. Run isolated rollback by checking out original current tree, rebuilding and comparing hashes. Abort on mismatches; do not edit expected hashes to pass.
5. Reconcile evidence only after actual runs; no automatic main merge or consumer runtime activation. Source rights, authority transfer, rollback, runtime approval and official release gates retain existing requirements. Strategy/Yi adapters remain separate.

## 4. Test vector design

See [cross_module_vectors_v1.draft.json](cross_module_vectors_v1.draft.json): 29 design-only cases, 69 reference arithmetic assertions completed in JS against manually authored expectations (not repository engine invocation). Every vector has explicit category, policy, input, expected, adapter target and note. Numeric parity only for supported stages; adapter parity where Yi consumes injected AS; expected difference is not failure; diagnostic has null for unknown results; semantic rejection maps native null/exception only at test boundary. Numeric tolerance abs/rel 1e-9 for unrounded arithmetic; explicit rounding where needed. Exact discrete comparisons. No tolerance for evidence or scope mismatches. Tests of input/expected values do not certify gameplay.

Future test harness (not implemented/registered in CI): load pack and validate unique IDs/policy/schema; use test-only Node wrapper loading selected current JS functions without modifying sources, and Python adapter for Yi; use supported ResearchAPI/SimulationSession where scenario equivalence can be established, internal helpers only for isolated unit tests. Report native outputs and normalized values, adapter version, exact commit and input hashes, expected vs observed, status PASS/FAIL/EXPECTED_DIFFERENCE/UNSUPPORTED/NOT_RUN. Do not label unsupported as PASS. Scope and unit validation before invocation. Separately run all legacy regressions and strict gates unchanged. No network or automatic upgrades.

## 5. FA-01–FA-09 follow-through

| ID | R02 result | Remaining acceptance |
|---|---|---|
| FA-01 | R2 pack/knowledge blob pins unchanged; Yi derived stats subset matches | Rights/authoring transfer unresolved; no new copy or canonical promotion |
| FA-02 | Actual pilot source and blob drift inspected; safe recovery sequence specified | Reproduce archived and current builds; parity, rollback and approval pending |
| FA-03 | Explicit unit/policy map and design vectors | Implement test-only adapters, run engines; classify discrepancies |
| FA-04 | Scheduler/defense/event boundaries compared; trace schema proposed | Full call graph, event semantics and pipeline unification not complete |
| FA-05 | Evidence crosswalk, identity/scope contract, Nimbus conflict noted | Per-field/alias mapping and reviewed admission; no source truth claim |
| FA-06 | Observation/calibration ledgers empty, client evidence remains blocking | Real reviewed measurements; no fabricated observations |
| FA-07 | Test evidence reporting and dependency sequence specified | Suite status index/trigger changes require separate approval |
| FA-08 | Preserve fixtures and generated outputs; no cleanup | Dependency/reachability proof before moving/deleting |
| FA-09 | Prior targeted-only clearance/credential limits unchanged | Owner review external hooks/settings/rights; not audited again |

## 6. Disposition

Round 02 design complete for bounded first contract slice. Proposed priorities: P1 isolated test-only compatibility harness and pilot recovery preparation; P0 rights and reviewed client evidence independent tracks. No engine rewrite or unified release gate. No exhaustive mechanic map, empirical verification, independent runtime execution, complete source rights review, or external security audit. Numerical reference calculations are synthetic and only verify draft expectations. Proposed schema and test tolerances are audit choices, not approved runtime behavior. This report and vector pack alone are documentation artifacts; do not interpret as implementation approval.
