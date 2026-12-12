# Yi Lab — Master Yi Digital Twin

Wild Rift Ranked. Current documentary knowledge: Core target 7.3h. Historical model: pinned 7.3g; M5 v0.2 has an opt-in mixed-version conditional experiment. Not a verified game simulator. HTML v0.1 is retired. See [roadmap](docs/ROADMAP.md) and [development contract](AGENTS.md).

## Run (Python 3.11+, from yi-lab)

No external dependencies.

```sh
python -m unittest discover -s tests -v
python -m yilab.core_reference summary
python -m yilab.scenario examples/core_combo.json
python -m yilab.build_optimizer examples/build_optimizer.json
python -m yilab.build_optimizer examples/build_optimizer.json --core-reference
python -m yilab.build_optimizer examples/build_optimizer.json --conditional-core
```

Core is the active factual reference, read in place with provenance and patch boundaries. The historical 7.3g simulation reads the verified original Laboratory R2 blobs via historical_r2.py; it is not a current roster or live-patch claim. The optional conditional experiment does not upgrade the default model. See [Core reference](docs/CORE_REFERENCE.md), [optimizer](docs/M5_BUILD_OPTIMIZER.md), [conditional model](docs/M5_CONDITIONAL_CORE.md) and [migration cleanup](docs/MIGRATION_CLEANUP.md).

## Integration and models

Supported API: `from yilab.scenario import SimulationSession, run_scenario`. Session config excludes actions; apply timestamped commands and read detached snapshots. Failed commands restore time, state and intermediate events. Legacy mutable APIs in mechanics, combat and timing remain for compatibility, not supported integration state. Scenario profiles: legacy, documented, extended (includes documented); input and result hashes support reproducible replay.

- [Core mechanics](docs/M1_CORE.md), [combat](docs/M1_COMBAT.md), [defense](docs/M1_DEFENSE.md), [timing](docs/M1_TIMING.md), [effects](docs/M1_EFFECTS.md), [profiles](docs/M1_PROFILE.md), [session](docs/M1_SESSION.md).
- [Generic interaction policies](docs/M2_INTERACTIONS.md), [mapping](docs/M2_MAPPING.md) and [research](docs/M2_RESEARCH.md). Named champion interaction research is deferred; synthetic policies are not game results.
- Historical inventory: `python -m yilab summary`; export: `python -m yilab export --out interactions.jsonl`. Research: `python -m yilab.champion_research --champion Jax`; mapping: `python -m yilab.champion_mapping --champion Jax`; fixtures: `python -m yilab.mechanism_fixtures`. These are historical candidates/questions, not active current knowledge or verified outcomes. Combined example: `python -m yilab.scenario examples/multi_ally.json`.

## Quality and evidence

Strict gate: `python -m yilab.quality` (BLOCKED=2); candidate report: `python -m yilab.quality --allow-blocked`. All 12 registered software debts were accepted within their documented scope; B01–B04 remain blocked. See [software acceptance](docs/M1_SOFTWARE_ACCEPTANCE.md), [quality ledger](quality/debt.json), [evidence](quality/evidence.json) and [checklist](docs/M1_EVIDENCE_CHECKLIST.md). `python -m yilab.acceptance` reports the initial non-exhaustive checklist.

```sh
python -m yilab.client_evidence quality/client_observations.json --attachments quality
python -m yilab.client_review quality/client_observations.json quality/client_reviews.json --attachments quality
python -m yilab.calibration quality/calibration_plans.json
```

Empty observation/review/calibration ledgers are intentional. Structural checks, review metadata, model predictions and CI success do not certify game accuracy or release. See [client evidence](docs/CLIENT_EVIDENCE.md), [trace](docs/M1_TRACE.md) and [calibration](docs/M1_CALIBRATION.md). External empirical work is deferred.

[Internal redundancy cleanup](docs/INTERNAL_CLEANUP.md) records refactoring decisions and rollback scope. Earlier README chronology remains in Git history and milestone documentation.

M5 v0.3 stack sensitivity: `python -m yilab.build_optimizer examples/stacked_core.json --stacked-core`; see [stacked research](docs/M5_STACKED_CORE.md).
