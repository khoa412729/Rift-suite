# Rift Strategist development contract

**Active freeze — owner direction 2026-12-12.** Follow the [Suite active development plan](../docs/ACTIVE_DEVELOPMENT_PLAN.md) and [root AGENTS.md](../AGENTS.md). Suspend this module's knowledge, model, heuristic, feature and UI updates until current Core expansion/documentary QA is accepted and the coordinated integration/migration batch is authorized. Preserve current implementation, evidence, pins, fixtures and mandatory read-only QA/CI. No runtime or scoring change, release or gate waiver. This overrides older execution scheduling only.

## Scope and baseline
- Product: actionable Wild Rift decision support, limited to Draft, Build and Game Plan. No simulator, research UI, statistical exploration or cross-runtime dependency.
- Current milestone: v1c Intelligence & Architecture Consolidation, internal checkpoint; no official v1c release yet. Frozen v1b DQ is the comparison baseline.
- Preserve Rift Core R2, Ranked 7.3g, save schema 91 and standalone offline behavior. Do not modify protected inputs or historical evidence to make a test pass.
- Work in `develop/v1c` or a workstream branch; commit coherent changes, release only after mandatory gates are independently supported. No version bump per batch.

## Engineering and evidence
- Edit `v1c/src`, `v1c/layout.json` and `v1c/research` authoring JSON, not generated HTML. Build with `python v1c/build.py Rift_Strategist_v1c_internal.html`.
- Read `v1c/docs/WORKFLOW.md`, `v1c/docs/IMPLEMENTATION.md`, `v1c/docs/release_gates.json` and `Rift_Strategist_v1a_Context_Transfer.md` before changes.
- Distinguish E0 unknown, E1 inherited, E2 inferred, E3 mechanically verified, E4 empirical. Do not upgrade evidence without support, fabricate weights or claim strategic efficacy from software assertions.
- Keep research, diagnostics, QA and calibration tools outside runtime packaging. New knowledge must improve a specific player decision, respect flex uncertainty and preserve legal items/runes/archetypes.
- No dead code deletion without reachability/compatibility check. Preserve migration contracts. Retain raw failure logs and baseline comparison results.
- Run `python v1c/validate_research.py`, `python v1c/qa_schema.py`, deterministic build and mandatory current contract/regression/stress suites listed in WORKFLOW. Record exact tested artifact hash and blockers. Never equate historical harness mismatch or native emulation with PASS.
