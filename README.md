# Yi Lab — Master Yi Digital Twin

Wild Rift Ranked 7.3g inherited baseline. Separate repository; no changes to Rift projects. Current checkpoint M1 partial: catalog, deterministic interaction backlog and Yi core event model. Not a verified game simulator.

Run with Python 3.11+: `python -m unittest discover -s tests -v`, `python -m yilab summary`, or `python -m yilab export --out interactions.jsonl`. No external dependencies. Core API: `from yilab.mechanics import YiState`. Every generated interaction is a research candidate, not proof of an interaction or legal loadout.

See docs/ROADMAP.md, docs/M1_CORE.md and AGENTS.md. Source blobs are recorded in data/catalog.json. Current catalog is inherited, not a claim of full live-patch coverage.
