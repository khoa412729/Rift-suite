# Rift Suite — repository routing contract

- Use `khoa412729/Rift-suite` as the canonical working repository and reference lookup location. `core/` is knowledge/provenance, `laboratory/` is simulation and inherited R2 data, `strategy/` is decision support. Respect each module's own AGENTS.md and existing boundaries.
- Resolve inherited R2 data at `laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json` (blob daeb85e3e815c2e2d6a00bb7e3261c692064c8ee) and `laboratory/core/Rift_Champion_Knowledge_v10_4_5_R2.json` (blob d598bc6e42be09d8cea9180dc71e65e4395b72d9). No silent pin upgrades.
- Legacy repository names in historical manifests, audit records and Core snapshot/consumer contracts identify provenance, not an instruction to fetch the old repos. Resolve preserved original refs in `legacy/original/<module>/...` and evidence through the recorded Suite archive branches. Do not rewrite original provenance or assume a missing pin is replaceable.
- Repository consolidation is NOT approval of canonical R2 authoring transfer, source redistribution, consumer runtime activation, game accuracy or product release. Keep those gates and module tests intact.
- No automatic fallback to old repositories. Report missing or mismatched sources. Source decommissioning remains separately gated by migration/acceptance.json and owner approval. For the former Yi-Lab repository, resolve original history through `legacy/original/yi-lab/main`; active work belongs under `yi-lab/`.

- `yi-lab/` owns specialized Master Yi simulation and evidence. Resolve its R2 pins locally under `laboratory/core/` in Suite, without network fallback. Keep Yi Lab's own QA, client evidence and model boundaries independent.

- Active development priorities: read [Prematch-first plan](docs/ACTIVE_DEVELOPMENT_PLAN.md) before selecting work. Preserve historical Foundation/Decoupling evidence and existing gates. Core is the current development priority (Core-first roadmap in core/docs/ROADMAP.md); Strategist remains the primary product but new feature expansion is frozen. Laboratory/Yi Lab work is demand-driven. This routing note does not authorize runtime activation, canonical transfer, or release.
