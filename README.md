# Rift Suite — consolidated workspace

One workspace for Rift Core, Rift Strategist and Rift Laboratory. Consolidation does not promote any development checkpoint to a release.

| Module | Path | Imported checkpoint |
|---|---|---|
| Rift Core | [rift-core/](rift-core/README.md) | develop/m1 |
| Rift Strategist | [strategy/](strategy/README.md) | develop/v1c |
| Rift Laboratory | Repository root | main (v1.1 candidate) |

Laboratory retains its existing root layout and pinned `core/` data; `rift-core/` is the separate shared knowledge project. Module-local workflows are preserved as source but not activated by GitHub Actions at nested paths. See [migration record](docs/RIFT_CONSOLIDATION.md) for exact source revisions and limits.

---

# Rift Laboratory v1.1 Finalization Candidate

Current checkpoint: v1.1 Finalization & Development Infrastructure. This is a candidate, not a certified final release. Core R2 / Ranked 7.3g pinned; no expansion of mechanism coverage. Start with `qa/quality/release_gate.json` for the actual decision, then `quality/requirements.json`, `quality/debt.json`, `quality/coverage.json`, `quality/sources.json`, `quality/regression.json`, and `quality/pins.json`.

Run `python dev/quality_gate.py --allow-blocked` from any directory (Python 3, Python Playwright, Chromium `/usr/bin/chromium`, Node + TypeScript). Without `--allow-blocked`, exit 0=PASS, 2=BLOCKED, 1=FAIL. Candidate packaging does not waive blockers. The pipeline builds twice, verifies pinned files, removes prior suite outputs, runs real tests, checks evidence hashes, records gate and bundles with CRC and SHA-256. `Rift_Laboratory_v1_1_preview.html` is the standalone runtime; filename retained for test compatibility. The full Foundation and historical compatibility harness are for regression only; generated harness excluded. Earlier reports in the bundle are historical; current evidence is in `qa/quality` and `qa/v11`.

Coverage is partial baseline; no fake verified client results. External blockers and incomplete architecture remain explicit in registries. For v1.2, change requirement registry only through an explicit approved scope decision, not to bypass failing tests.
