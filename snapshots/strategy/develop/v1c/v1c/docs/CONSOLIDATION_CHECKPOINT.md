# Internal consolidation checkpoint 02

Base: f6c188bc43d8870a077b9d3b42b521f0f99ce8d4. Boundary checkpoint be834ed passed smoke CI (run 46340608074).

- Merged effective planFor, stratModeFor and stratRank definitions into their original declaration sites. Removed their superseded bodies and reassignment statements. References resolve to the same implementation after bootstrap. No intentional ranking or build behavior changes.
- The candidate HTML was reconstructed with exact old-to-new source block replacement. CI compares it byte-for-byte with the canonical Python build; if it differs, the checkpoint fails.
- A narrow 33-case browser comparison tests decisions, briefs, mode, ranking and archetype selection against the actual pre-refactor v1c artifact. This is behavioral parity, not strategic efficacy. Keep this exact-parity test for the refactor checkpoint; later approved decision deltas require explicit fixture revisions, not blanket suppression.
- Imported manifest and QA are historical evidence for the original artifact. Do not reuse their hashes as evidence of the changed candidate. No release, no changes to Core R2, Ranked 7.3g, or schema 91.
- Architecture gate remains PARTIAL. Other overrides, typed evidence activation, full dependency audit, semantic decision validation and native compatibility remain open.
