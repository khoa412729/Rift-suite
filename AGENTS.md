# Development contract

- Target Wild Rift Ranked, not PC League. Keep patch explicit and never silently upgrade data.
- Yi Lab only. Upstream repositories are read-only references for this project.
- Use `khoa412729/Rift-suite` as the canonical Rift reference repository; Laboratory material is under `laboratory/`, Core under `core/`, Strategy under `strategy/`. Resolve inherited Laboratory pins from `laboratory/core/`; preserve their exact blob IDs and patch scope. The original Rift-Laboratory repository is historical provenance only, not an active lookup or fallback source. Missing or mismatched pins must be reported, not silently replaced.
- Work in milestone-sized batches. Separate inventory, documented, modeled, simulated and client-verified evidence. No fake verification or fabricated values.
- Preserve source blob IDs and distinguish inherited claims from current-patch proof. Mark unsupported combinations and unknown behavior explicitly.
- Never claim coverage from number of generated candidates. Track denominator, evidence status, unresolved and inapplicable separately.
- Run tests before release; no release certification until evidence and acceptance gates pass. CI green is code health, not game accuracy.

- New integrations must use SimulationSession or run_scenario. Legacy mutable objects are internal/compatibility APIs; do not expose them as supported public integration state. Preserve command-level rollback and detached snapshots.
