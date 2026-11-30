# Yi Lab — Master Yi Digital Twin

Wild Rift Ranked 7.3g inherited baseline. Separate repository; no changes to Rift projects. Current checkpoint M1.3 debt remediation, partial: inventory, Yi core event model, combat and defensive scenario adapter. Not a verified game simulator.

Run with Python 3.11+: `python -m unittest discover -s tests -v`, `python -m yilab summary`, or `python -m yilab export --out interactions.jsonl`. No external dependencies. APIs: `from yilab.mechanics import YiState`, `from yilab.combat import Combat, Target, Policy, Proc, Damage, Modifiers`. Every generated interaction is a research candidate, not proof of interaction or legal loadout.

See quality/debt.json for tracked defects and external evidence blockers. See docs/ROADMAP.md, docs/M1_CORE.md, docs/M1_COMBAT.md, docs/M1_DEFENSE.md and AGENTS.md. Source blobs are recorded in data/catalog.json. Current catalog is inherited, not a claim of full live-patch coverage.
