# Rift Suite

Unified private development workspace. No release promotion.

- [Core](core/README.md) — shared knowledge and provenance.
- [Strategy](strategy/README.md) — tactical decision support.
- [Laboratory](laboratory/README.md) — simulation and QA.

The full Git history and evidence migration has been verified, and all three module CI workflows passed on the migrated module trees. Historical branches and tags are namespaced under `legacy/original/<module>/`. Full GitHub evidence is preserved on `archive/migration-evidence-20261208T025044Z`.

See [repository routing contract](AGENTS.md), [operational cutover](migration/OPERATIONAL_CUTOVER.md), [machine-readable acceptance](migration/acceptance.json) and [migration results](migration/migration-result.json). Source repositories must not be deleted until outstanding owner and dependency checks are cleared. Candidate CI is not product release approval.

For historical run and artifact IDs, use the [legacy evidence index](migration/LEGACY_EVIDENCE_INDEX.md). The completed migration workflow is retired; its original definition remains under `migration/retired-workflows/` for recovery reference only.
