# Yi Lab — Master Yi Digital Twin

Wild Rift Ranked: Core documentary target 7.3h; historical simulation 7.3g. Yi Lab is a Suite module. Current checkpoint M2.1 research inventory; M1 evidence blocked, partial: inventory, Yi core event model, combat and defensive scenario adapter. Not a verified game simulator.

Run with Python 3.11+: `python -m unittest discover -s tests -v`, `python -m yilab summary`, or `python -m yilab export --out interactions.jsonl`. No external dependencies. APIs: `from yilab.mechanics import YiState`, `from yilab.combat import Combat, Target, Policy, Proc, Damage, Modifiers`. Every generated interaction is a research candidate, not proof of interaction or legal loadout.

See quality/debt.json for tracked defects and external evidence blockers. See docs/ROADMAP.md, docs/M1_CORE.md, docs/M1_COMBAT.md, docs/M1_DEFENSE.md and AGENTS.md. Source blobs are declared and verified in yilab/historical_r2.py; no local catalog copy. The canonical upstream reference is [Rift-suite](https://github.com/khoa412729/Rift-suite), with inherited Laboratory blobs under `laboratory/core/`. Original blob IDs and 7.3g scope are unchanged; the old Rift-Laboratory repository is historical provenance only. Current catalog is inherited, not a claim of full live-patch coverage.

Strict gate: `python -m yilab.quality` (BLOCKED=2); candidate reporting: `python -m yilab.quality --allow-blocked`. Evidence registry: quality/evidence.json. `Policy(documented_yi=True)` opts into documented E reset, differentiated R takedown cooldown reduction, and W guard/late mitigation; legacy scenario defaults remain for compatibility. No client verification.

Timing API: `from yilab.timing import TimedCombat` (isolated scenario state, explicit distances and windup). See docs/M1_TIMING.md and docs/M1_EFFECTS.md for timed shields, modifier stacking and vamp policies. Remediation code passed CI at 09e246b (run 46428939663); strict release remains BLOCKED. See quality/debt.json for unresolved work.

M1.5: source-linked formula helpers in `yilab.profile`; validate client submissions with `python -m yilab.client_evidence quality/client_observations.json --attachments quality`. Empty ledger is intentional. Structural validation does not certify authenticity; independent review still required.

`Policy(extended_yi=True)` opts into Q target-kind and explicit critical-mark damage, dynamic W heal interpolation, and raw R movement bonus reporting. `Target(kind="monster")` or `kind="minion"` selects PvE Q damage. E passive remains a separate helper to prevent AD double-counting. These are scenario assumptions, not a verified patch implementation.

Client review records: `python -m yilab.client_review quality/client_observations.json quality/client_reviews.json --attachments quality`. Review metadata is not proof of human identity or authenticity; strict gate remains blocked.

Scenario runner: `python -m yilab.scenario examples/core_combo.json`. Explicit profiles legacy/documented/extended (extended includes documented mechanics). JSON input and output hashes identify replayable scenarios; no live-game accuracy claim. Low-level mutable API remains for compatibility, not the recommended integration surface.

Calibration: `python -m yilab.calibration quality/calibration_plans.json`. Replays scenarios for reviewed numeric groups, checks hashes and reports per-sample errors. Empty plans intentional; no client evidence or automatic certification.

M1.8: diagnostic adapters for all 11 measurement groups (not all subcases). Inherited stats are separate from scenario predictions; packet sequence is exact-match only. See docs/M1_TRACE.md and docs/M1_CALIBRATION.md.

D10/D11 software scope accepted at 8b928fe (CI 46433737297). D09 accepted for supported integration at fe8e811 (CI 46438181607); B01–B04 and client calibration remain blocking. See docs/M1_SOFTWARE_ACCEPTANCE.md.

Supported public integration: `from yilab.scenario import SimulationSession, run_scenario`. Session config is a scenario without actions; apply one timestamped action and read a detached snapshot. Failed commands roll back elapsed time and all intermediate events. Legacy Combat/YiState/Target/TimedCombat object APIs are low-level mutable compatibility interfaces, not supported integration surfaces. Python private attributes are not a security boundary.

Evidence checklist: `python -m yilab.acceptance` (39 initial conditions; not exhaustive). All 12 registered software debts accepted within their documented scopes; four evidence blockers remain. M1 is not fully accepted for game accuracy or release.

M2 research: `python -m yilab.champion_research` or `python -m yilab.champion_research --champion Jax`. Metadata is pinned and partial, questions are not outcomes.

Parallel M1 remediation: `r_rank=0` models an unlearned ultimate, disables casting and (as an explicit hypothesis) its takedown refund. No client confirmation; P lethal-primary retarget remains unresolved.

M2.2 scenario actions: `attack_guard` (target/null for Yi, dodge/block, duration), explicit incoming `hit_kind`, optional attack `retarget`. These are generic hypotheses, not champion-specific verified interactions. See docs/M2_INTERACTIONS.md.

M2.2b adds explicit `control` scenario action (blind, hard, attack_speed_slow, movement_slow); generic hypotheses with source-backed research questions, not automatic champion skill simulation.

M2.3: `defense` supports explicit untargetability, damage immunity and death floor; `control` adds root/silence/disarm/stun/airborne/polymorph; `shield` supports magic-only `blocks_control`. See M2 interactions documentation; no named champion behavior verified.

M2.4: timed `ally_buff`, `ally_heal`, `cleanse`, `ally_hit` and `resistance_debuff` actions add generic allied synergy hypotheses. No automatic named champion mechanics; see docs/M2_INTERACTIONS.md.

M2.5: finite ally_hit charges, timed attack_range/tenacity, periodic_heal, optional overheal shield, ally_zone and zone_distance. Synthetic combined example: `python -m yilab.scenario examples/multi_ally.json`. Zone membership is explicit distance, not autonomous movement; no champion-specific outcomes verified.

M2.6 mapping: `python -m yilab.champion_mapping` (or `--champion Jax`). Generic capability mapping only, no champion implementation or verified pair outcome.

Generic mechanism regression pack: `python -m yilab.mechanism_fixtures`. Reports generic fixture associations only, no named champion results.

M2.7: explicit `spell_shield`, `directional`/`directional_side`, `periodic_damage`, `stack_mark`, `resistance_buff` scenario actions. Generic fixture pack expanded to 29 cases. These are partial synthetic policies, not named champion implementations.

M5 bounded internal build research: `python -m yilab.build_optimizer examples/build_optimizer.json`. Static stat projections using the pinned 7.3g data and existing scenario API; item effects explicitly omitted, no live legality or game accuracy. See docs/M5_BUILD_OPTIMIZER.md.

Core documentary integration: `python -m yilab.core_reference summary`, or add `--core-reference` to the build optimizer CLI. Read current checked-out Core in place, with explicit version and source boundaries. No 7.3g model/pin upgrade. See docs/CORE_REFERENCE.md.

Active knowledge: `python -m yilab.core_reference summary`. The old `python -m yilab summary` is a historical 7.3g inventory, not latest knowledge. Three duplicate data projections removed; legacy simulation reads verified inherited sources in place. HTML v0.1 retired. See docs/MIGRATION_CLEANUP.md.

M5 v0.2 research: add `--conditional-core` to the optimizer command to compare explicit mixed-version on-hit assumptions with Core provenance. Not a 7.3h model upgrade. See docs/M5_CONDITIONAL_CORE.md.
