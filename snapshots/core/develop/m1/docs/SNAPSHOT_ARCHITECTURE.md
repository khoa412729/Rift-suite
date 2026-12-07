# Single Source of Truth + Versioned Offline Snapshots

**Decision:** Rift Core is the target shared factual authoring authority. Existing R2 originals remain immutable in Laboratory while third-party rights are unresolved. Reference-only research cannot activate simulation parameters. A generated snapshot may contain necessary local copies, with verified source pin and consumer-specific compatibility; they are not independent authoring sources.

## Migration sequence
1. Preserve original R2 and main runtime.
2. Audit embedded data and construct legacy adapter from existing pinned input (Lab pilot).
3. Regenerate exact old engine source, compare both HTML builds and run full candidate gate.
4. Resolve source rights, design canonical-to-consumer mapping, verify offline/rollback and get explicit pin-cutover approval.
5. Only then change the source authority and adopt an approved immutable snapshot; retain historical regression fixtures.

The Lab-only projection is intentionally not a generic export of verified Core facts. Engine part 3 still applies existing legacy overlays. Strategy and Yi Lab are untouched. No network fetch at runtime, no automatic update of pins, no release approval implied. See integration/snapshot_contract.json.
