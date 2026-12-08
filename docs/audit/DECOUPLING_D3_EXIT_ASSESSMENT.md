# D3 exit assessment — bounded numerical consolidation

Main baseline: 6f613fe2d074fe2b5a9391d58fd5acefa55d5038.
Exact integrated candidate source: 0e9479bc82556940fdb06cad4161ada9ea0a4c90.
Integration tested commit: 0eb6143b7057356ebafbe7537d3c166d2b362d80.
Evidence: DECOUPLING_D3_INTEGRATION_EVIDENCE.json, rehearsal run 48040247942, integration run 48041972795.

## Decision
Accept the integrated two-helper refactor as a scoped development candidate. Do not conflate it with full closure of L1, TD-10, TD-14 or TD-15. D3's broad engineering goal has remaining explicit scope; no need to refactor every intentional policy variant. Native Lab source and standalone HTML are committed only on the candidate branch. D4 activation remains blocked.

## Acceptance reconciliation
- Source-reviewed boundary map and D1 direct-call graph exist. A candidate-specific targeted graph for the two new helpers is still needed for auditable closure of their direct ownership; not an exhaustive dynamic graph.
- T02-LAB native dispatch fixture: four conditions, primary/compat parity. Historical cross-engine T02 remains UNSUPPORTED (delayed impact equivalence not demonstrated).
- Signed/legacy-clamp resistance, shield ordering and crit/AS policies: historical vectors and native fixtures preserve explicit differences. New targeted coverage should exercise all four changed crit consumers, including actual Double Strike/Lightslinger packets, and verify typed shield grant ancestry on real engine output. Generic 144-case matrix does not prove every such branch was executed.
- 43 original vectors: 30 PASS, 6 EXPECTED_DIFFERENCE, 6 DIAGNOSTIC, 1 UNSUPPORTED, 0 FAIL. All native suites, build, package and release policy passed both rehearsal and committed-source integration. Both output hashes exactly bind the rehearsal and its isolated rollback to the integrated candidate.
- 617 unaffected main blobs unchanged, 5 intentional changed product files; six pins intact. No unrelated runtime drift observed within tested matrix. No general gameplay equivalence claimed.
- TD-10, TD-14, TD-15, TD-25 and external blockers remain OPEN/BLOCKED. No source rights, canonical, consumer, client or release acceptance.

## Next bounded engineering action
Targeted graph and branch-specific differential fixtures only. Freeze additional broad refactoring until a concrete duplicated implementation and regression benefit are identified. Then reconcile the exact D3 acceptance and decide whether to retain a scoped checkpoint or close technical D3 (not native release debts). D4 governance depends on actual O1/O5 evidence and other prerequisites; do not attempt consumer activation or delete redundant data based on D3.

No new empirical evidence or production deployment.
