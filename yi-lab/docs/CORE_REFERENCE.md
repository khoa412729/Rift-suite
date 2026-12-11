# Core → Yi Lab documentary integration (2026-12-11)

Reviewed Suite HEAD `cb1747f41d6a65fc3419f9c8a5ff06532d491cba`, all four native workflows passed. Owner request: update Yi Lab information from latest Core, not HTML. This is a read-in-place reference bridge, not a patch upgrade, new simulator, source transfer or release. Existing R2 7.3g engine, stats, pins and scoring stay unchanged. Core target 7.3h and owner-confirmed December 10 observations remain documentary.

## Use from yi-lab
```sh
python -m yilab.core_reference summary
python -m yilab.core_reference entity ability:master-yi-q
python -m yilab.core_reference entity item:blade-of-the-ruined-king --field effect.target_current_health_ratio_melee
python -m yilab.core_reference entity spell:teleport
python -m yilab.core_reference section master_yi_total_documentary_acceptance
python -m yilab.core_reference section item_rune_spell bounded_nonchampion_acceptance
python -m yilab.core_reference formula bork_raw_on_hit_melee 2000
python -m yilab.build_optimizer examples/build_optimizer.json --core-reference
```

API: `from yilab.core_reference import query`; calls return detached JSON-compatible values. The optional optimizer flag attaches a separate reference result, never changes candidate generation, stats, engine input, rank or legality. No HTML changes.

All 14 Yi-specific receipts are available, including individual stats/PQWER, 10 pairs, 175 historical item identities and 2 separate candidates, 52 runes, 9 spell identities, 14 shared families, 18 event chains, 7 selection fixtures and 81,900 nominal routing triples. Shared combat, item, rune, spell, economy/map/objective and patch references are accessible by entity or explicit shared section. Other champion interactions are excluded, not certified. Ledger history, exact scope, owner fields and uncertainty remain separate; Core's existing strict item map selector, generic lookup, owner projection and conditional formula calculator are reused in an isolated worker. The owner projection preserves conflicting and excluded observations, does not choose Arena Teleport as standard, and never extends December 10 fields to other patch queries. The 56 conditional recipes are not executed game events.

No duplicate Core data files are created. Every query reads the local source files once and returns their current Git blob hashes; changes since the reviewed checkpoint are marked explicitly. Changes to the reused Core helper code fail closed until review. Missing local Core has no fallback. Do not export bulk protected data or interpret metadata coverage as gameplay. CI checks native integration, owner BORK correction, Teleport exclusion, candidate distinction, receipt coverage, scope restrictions and unchanged optimizer model. Revert this candidate only to roll back. Existing empirical/rights/runtime/release gates unchanged.

Post-integration cleanup: active reference queries remain separate from historical R2 projections, now generated in place by historical_r2.py rather than copied JSON files. See MIGRATION_CLEANUP.md.
