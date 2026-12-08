# D1 exit decision — bounded review / no extraction

Baseline main 6f613fe2d074fe2b5a9391d58fd5acefa55d5038. D1 continues from D0 audit branch and Slice 04 head 3594be741d907f5137b99d00ec53973e6be583a1.

## Scope and acceptance
The original ownership policy remains unchanged. D1 register completeness is not equivalence of every field, nor source clearance, nor approval of semantic extraction. All 242 fields, 458 claims and 2,264 ordered net transition occurrences receive an explicit disposition; preserve null/absent, units, scope, candidate identifiers and local provenance. Retain unresolved mappings and all seven ordered stages. No proposed independently extracted semantic override is accepted. The original D1 acceptance for any future extracted override must be demonstrated non-vacuously before that extraction; no change to D2/D3/D4 prerequisites or native release gates.

The only narrow next engineering candidate is an R06 byte-identical projection rehearsal, subject to separate acceptance of that bounded scope: reconstruct the exact initial engine source blob, keep every installer, initializer, alias and freeze ordering; do not move canonical knowledge. If reconstruction fails or changes the source identity, stop. D2 must freshly verify two builds, both HTML artifacts, native full Lab QA and isolated rollback; historical evidence does not satisfy these gates.

## Early-read review
PROFILE101 (engine_part3.js line 691) reads the initial effects catalog. Later NEW102 and NEW103 loops update cached tiers (lines 787 and 836), and combatProfile101 recalculates tier using the supplied db and usable statuses. Comparing the retained cache with a final-data recomputation is a diagnostic, not a full counterfactual of all initialization effects or proof of downstream output drift. Direct-final-R2 materialization and installer bypass remain blocked. Existing runtime paths and source rights remain unchanged.

## Disposition
Close the repeated broad inventory loop once fresh CI and metadata completeness are established. Keep the semantic extraction track explicitly open for relevant proposed overrides only, not indefinite review of all unrelated call sites. D2 exact reconstruction is a separate test-only rehearsal; no product merge or runtime activation in this slice. D3 scheduler equivalence and native event contract remain separate. No gameplay evidence or verification promotion.

See Slice 05 execution evidence for exact tested commit and results; this document is not itself an execution result.
