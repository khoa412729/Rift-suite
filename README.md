# Yi Lab — Master Yi Digital Twin

Wild Rift, Ranked 7.3g inherited baseline. Separate repository; no changes to Rift projects. Initial checkpoint M0: catalog + deterministic interaction backlog. This is not a verified game simulator.

Run with Python 3.11+: `python -m unittest discover -s tests -v`, `python -m yilab summary`, or `python -m yilab export --out interactions.jsonl`. No external dependencies. Every generated interaction is a research candidate, not proof of an interaction or legal loadout.

See docs/ROADMAP.md and AGENTS.md. Source blobs are recorded in data/catalog.json. Current catalog is inherited, not a claim of full live-patch coverage.
