# M5 — Master Yi Build Optimizer v0.1 (internal research)

Baseline: `a48bcf0c22c7a74b3be2553db8097364c6d6c096` (Master Yi bounded documentary acceptance, four exact workflows PASS). Implements a demand-driven M5 pilot; M2 inter-champion work remains deferred. No new engine, source admission, production integration or release.

Run from yi-lab:
```sh
python -m yilab.build_optimizer examples/build_optimizer.json
python -m unittest discover -s tests -p test_build_optimizer.py -v
```

The input explicitly sets a pinned patch (7.3g), a supported pool and lane, gold budgets, maximum unique items, level, E/R ranks, target HP/armor/MR, burst and sustained horizons, and an incoming raw packet. Candidate subsets are deterministic and bounded (100 feasible maximum; no silent truncation). Empty baseline included. The two lanes are pure component stat projections and finished item static projections, never pooled together. Historical Black Cleaver/Terminus conflict is excluded; duplicates disallowed as a search restriction, not a current rule. No actual shop legality claim.

Read existing R2 bytes in place; verify the Git blob ID before using prices and stat fields. No new copy or update. Use inherited_stat for base stats, catalog AS parameters and declared weighted growth assumption. Map AD, AS percentage points, HP, armor, MR, AP, mana, haste and lifesteal percentage points; report other stats and all item effects explicitly as omitted. No crit, active, rune, spell, boot, E passive AD, named opponent, item proc or recipe model. Core 7.3h documentary knowledge is referenced only, not promoted into the existing 7.3g engine.

Each candidate uses isolated SimulationSession with the extended profile, E and optionally R at time zero, uninterrupted access and deterministic noncritical attacks. Advance at the modeled attack cycle or measurement boundary; report damage actually removed from target HP, capped at target HP, not overkill or infinite dummy DPS. DPS = damage divided by full requested window. Defense is a separate run_scenario incoming packet, no W, no active mitigation or item passive. Report remaining HP, fraction, incoming HP damage and input/result hashes. No actual match inference. Rank per budget and target by DPS, burst, remaining HP and incremental damage per gold relative to empty baseline; no composite scoring, no cross-target averaging. Equal outcome prefers lower price then stable ID. Budget checkpoints are independent subset comparisons, not a purchase path optimizer.

Tests cover matched components, budget bounds, deterministic replay, explicit omission, conflict, invalid input, lethal clipping and exact burst boundary. Example is illustrative synthetic conditions, not a recommended build. Next: model named item effects one at a time with admitted versioned parameters and counterexamples; then crit, rune/spell scenario parameters and legal purchase paths; keep unresolved event-order alternatives separate. No client work required for internal software QA. Release and evidence gates unchanged. Rollback: revert this candidate only.

Optional `--core-reference` attaches Core's documentary evidence for the requested item pool without changing any optimizer result. See CORE_REFERENCE.md. This is not a 7.3h model upgrade.

M5 v0.2 optional `--conditional-core` experiment adds separately labeled Core-derived conditional effects and parameter provenance; see M5_CONDITIONAL_CORE.md. Historical default remains unchanged.
