# Rift Suite

Unified private development workspace. No release promotion.

- [Core](core/README.md) — shared knowledge and provenance.
- [Strategy](strategy/README.md) — tactical decision support.
- [Laboratory](laboratory/README.md) — simulation and QA.
- [Yi Lab](yi-lab/README.md) — Master Yi specialized interaction model and simulation.

The full Git history and evidence migrations have been verified, and all four module CI workflows have passed on their accepted module trees. Historical branches and tags are namespaced under `legacy/original/<module>/`. Full GitHub evidence is preserved on `archive/migration-evidence-20261208T025044Z`.

See [repository routing contract](AGENTS.md), [operational cutover](migration/OPERATIONAL_CUTOVER.md), [machine-readable acceptance](migration/acceptance.json) and [migration results](migration/migration-result.json). The owner reported deletion of the three original Rift repositories, confirmed by HTTP 404. Yi-Lab source has also been removed by the owner (HTTP 404 confirmed). Post-decommissioning integrity and all four fresh CI workflows passed on `a972aea6db90a1055892e88f8075bfb71d3b4147`; technical migration is closed. See acceptance.json for evidence and residual external-integration scope. Candidate CI is not product release approval.

For historical run and artifact IDs, use the [legacy evidence index](migration/LEGACY_EVIDENCE_INDEX.md). The completed migration workflow is retired; its original definition remains under `migration/retired-workflows/` for recovery reference only.

Yi Lab original history: `legacy/original/yi-lab/`; evidence: `archive/yi-lab-evidence-20261208T033332Z`. See [Yi Lab migration result](migration/yi-lab-result.json) and [Yi Lab acceptance](migration/YI_LAB_CUTOVER.md). The Yi Lab import workflow is retired. Independent QA and release gates remain in force.
