# Remediation round 05 — dependency isolation

> Historical evidence is preserved in Rift Suite. Original run IDs and source commits retain their provenance. See the [legacy evidence index](https://github.com/khoa412729/Rift-suite/blob/main/migration/LEGACY_EVIDENCE_INDEX.md) for artifact lookup and [Suite Actions](https://github.com/khoa412729/Rift-suite/actions) for current CI.
Baseline `631993e2a5bad4c8a1c256cf055889ec85aeacd4`, [CI 46439176215](https://github.com/khoa412729/Rift-suite/tree/archive/migration-evidence-20261208T025044Z/laboratory/workflow-runs/46439176215) SUCCESS; downloaded candidate 15388127820, verified CRC, exact ZIP membership and all 187 manifest entries (SHA-256 and byte counts). Release BLOCKED.

| Workstream | Outcome | Remaining |
|---|---|---|
| TD-10 | Explicit inventory policy boundary: roster membership, exclusivity, role and archetype supplied by a compatibility adapter rather than read directly inside resolveInventoryForPolicy. Build check rejects direct references to six named globals in this function; ownership covers 27 declarations. | Legacy adapter and transitive/global dependencies remain; not full module isolation. |
| TD-14 | Resolver takes explicit database and policy, preserving existing inventory rules and output. 572 cases across 143 champions, two levels and two inventories; custom policy honored, disallowed roster and exclusive group rejected. | Conditional and legacy semantics acceptance remains. |
| TD-15 | Fail closed on malformed trace container/event structure, invalid current timestamps/action IDs, projection exceptions and duplicate native dispatch IDs before they can be overwritten in the projection. Regression includes malformed and valid synthetic fixtures. | Full producer-side ancestry and event taxonomy not complete. |
| TD-25 | Recheck passed suite runtime identity and log/evidence byte hashes after concurrent suites complete, before packaging. Tests reject modified log, modified evidence and wrong runtime. | Strict acceptance remains BLOCKED. |

Local build PASS, full-result differential parity 240/240 against verified Round 04 runtime (all partial), completion 65/65, finalization 104/104, gate policy 23/23. File-origin remains blocked by local browser policy; offline workflow fallback PASS. Runtime SHA-256 `7aa2919101c49ad553d25394197d5320981a7567f116d8b176a3e856d8212ea9`. The policy boundary is scoped, not a proof of all engine dependency isolation. No formula, Core, pin, coverage, debt disposition or status cap changes. Fresh CI pending; tracked standalone remains earlier accepted candidate.

Four external blockers remain pending actual evidence; no duplicate readiness work. Round 06 should prioritize actual conditional stat and event producer gaps over further extraction-only or audit-only work. No merge, release or v1.2 transition.
