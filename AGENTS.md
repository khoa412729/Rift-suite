# Development contract

- Target Wild Rift Ranked, not PC League. Keep patch explicit and never silently upgrade data.
- Yi Lab only. Upstream repositories are read-only references for this project.
- Work in milestone-sized batches. Separate inventory, documented, modeled, simulated and client-verified evidence. No fake verification or fabricated values.
- Preserve source blob IDs and distinguish inherited claims from current-patch proof. Mark unsupported combinations and unknown behavior explicitly.
- Never claim coverage from number of generated candidates. Track denominator, evidence status, unresolved and inapplicable separately.
- Run tests before release; no release certification until evidence and acceptance gates pass. CI green is code health, not game accuracy.

- New integrations must use SimulationSession or run_scenario. Legacy mutable objects are internal/compatibility APIs; do not expose them as supported public integration state. Preserve command-level rollback and detached snapshots.
