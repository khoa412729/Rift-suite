# Interaction Intelligence Completion — Batch A

Reference 395d5c22761ccb71edfb14f6a51926e9769deb3e; run 46403500962 full CI success. 22 explicit pair rules derived from existing scoped E3 descriptions; new inference is E2, not a newly verified match interaction. 8 attack-denial pairs (Kog'Maw/Vayne against Jax/Shen/Nilah/Teemo), 2 retaliation (Rammus), 4 eligible CC cleanse windows (Milio), 1 airborne exception (Braum vs Milio), 3 conditional CC follow-ups (Seraphine), 4 magic damage follow-ups (Amumu). Direction-specific advice in each pair, side restriction, dual source references, no numerical score change. Claims remain unchanged. No assertion that true damage guarantees attack delivery, cleansing removes knockup, or all magic damage is converted into true damage. No live conditions inferred.

Pair registry in interaction_rules.json is separate from six inherited generic rules. Validator rejects unsupported references, duplicate/self pairs, malformed side/relations, missing advice and score weight injection. Runtime gates on actual known identities and relation side, abstains on contradictory identity. No cap before synthesis; existing two-primary display priority retains all additional conditions. Integrates into candidate explanations, shared selected synthesis and Build/briefing. Historical mechanism suites retain their old assertions. New benchmark exhaustively checks 40,612 ordered champion/side contexts and 44 expected scoped activations; tests both perspectives and sides, wrong-side and contradiction guards, actual views, candidate scoring equality and unchanged decisions except added reviewed advice. Fixture slot legality independently checked against catalog. Full CI pending. This is not exhaustive interaction coverage or release qualification. Existing 3 ranking hypotheses remain open.

## Batch A verified

Run 46405309133 SUCCESS, artifact 15371324678, SHA-256 `be5058cf2b54dbd5287fc2f0e5118565c9f7a6392886246828875fc8ac27930d`. 536/536 assertions, 40,612 contexts, 44 directed activations, no page errors or HTTP requests. Original 24 and holdout 15/18 hypotheses retained.

## Batch B — 100 additional scoped pairs

New batch policy: target at least 100 useful, evidence-supported new pairs per batch, not arbitrary combinations. 100 additions: 20 attack denial, 5 retaliation, 31 dash gates, 14 CC immunity, 4 cleanse windows, 3 CC follow-up, 8 trap follow-up, 8 Ball coordination, 7 attack support. All 22 prior rows preserved; 122 total, 244 ordered activations. Distinct pair/side keys, source references and supported role assignments verified in precommit static catalog check (0 invalid pairs). Registry indexed by champion rather than scanning all pairs on every candidate. Defensive perspective classified as response for retaliation, dash denial and CC immunity. Conditions from prior E3 descriptions yield E2 inference; no additional E3, arbitrary scoring, guaranteed combo or live-state claim. Explicit grounding condition is before mobility activation, not automatic interruption of every dash. Existing typed Poppy/Rakan pair not duplicated. Nami attack-support notes do not assert identical on-hit consumption across all effects. Cumulative QA retains the 22 original rules, independently enumerates all 122 relationships, validates actual selected views and candidate ranking parity, exhaustive ordered contexts, mixed legal draft and actual removal. Pending CI, no gate promotion or release.

## Batch B verified

Run 46406289441 SUCCESS; artifact 15373195792; candidate SHA-256 `079849b6fa14bcbd42a2fa9b3c900bdbada00a3a9de9417de436fcae0cce8e50`. 2948 assertions, 122 pairs, 40612 contexts, 244 directed activations, no page errors or HTTP requests.

## Mechanism-based Interaction Engine

Replace pair-by-pair expansion with curated capability membership from existing scoped E3 claims and 22 compatibility templates across 32 capability groups. Compile at build time into 153 additional E2 conditional relationships; 275 total including preserved 122 explicit overrides, 550 directed activations. Exclude known typed overlaps, impossible allied slot combinations, self-pairs and duplicate pair/side keys; earlier explicit or template wins. One unused reserved capability group is not counted as an active rule. Frozen role map checked against actual runtime. Direction-specific groups, source IDs, ability labels and pre-game advice flow into same indexed runtime, selected synthesis, candidate and briefing. No additional E3 claims, weights or live-state assertions. First-pass semantic rule design is editorial inference, not independent in-game validation. Some narrower legacy generic control advice may coexist with a specific two-source conditional row; historical control test still asserts the original control family, new paired rows separately tested. Preserve prior explicit row values and prior tests. Full QA pending; no release. Do not force 500 by combining unsupported capabilities. Future capacity depends on more scoped evidence and rules, not combinatorial count alone.

## Mechanism Engine 1 observed CI

Run 46407972169 FAILURE: only Scoped two-claim interaction benchmark failed, at exact role map equality. Static reconstruction from protected BASE_META and EXTRA shows 20 role order differences, zero membership differences: runtime preserves BASE_META-first, EXTRA-second instead of sorted union. Other steps passed, including schema, reproducible HTML and original/holdout editorial audits. Candidate not fully verified. Do not weaken equality; correct registry and add build-time admission against protected source plus negative controls for ordering and membership.

## Mechanism Engine 2

45 capabilities (+13), 36 templates (+14), 289 compiled pairs (+136), 411 total including unchanged 122 explicit overrides. Precommit independent JS compilation confirmed all 153 prior generated rows byte-for-value identical after role correction and new template append; 20 role order changes, no membership changes. New relations: single ability block, self cleanse, conditional channel interrupt/displacement, magic resistance shred, Sunlight follow-up, revival/reset uncertainty, return-position zone pressure, outside-zone defense, Galio entry support, peel displacement and channel setup. No unobserved readiness, damage numbers, guaranteed combo or guaranteed reset. Single pair/side precedence remains a limitation: additional applicable mechanisms may be omitted when a prior rule occupies that pair. QA retains all previous fixtures, exact runtime role ordering, prior manifest comparison, 822 directed activations across 40,612 contexts, selected views, candidate scoring parity and named negative controls. Full CI pending. No weight or protected-core changes, no release.

## Engine 2 observed CI

Run 46409708645 FAILURE, only Scoped two-claim interaction benchmark failed. Role audit passed. Wrong-side assertion wrongly required empty output for Miss Fortune/Kennen, although ally channel setup is a valid independent rule and enemy channel risk is a different rule. Fix test to compare exact expected membership for each side and prove the original rule abstains, not suppress real ally advice. Other steps passed. Do not mark candidate verified.

## Multi-mechanism Engine

Schema 2 deduplicates by unordered champion pair + side + relation (not pair alone). Typed exclusions scoped to their original relation. Preserves all 122 explicit and 289 generated prior rule values, adds 3 previously masked Darius relations (Tryndamere, Kindred, Zilean); 414 total relationships across 411 distinct pair sides. 131 same-relation suppressions logged with winner, labels, relation and identities, 4 role-invalid and 1 self candidates recorded; no silent discard. Same-relation rules with different abilities can still require future semantic refinement; the ledger allows auditing rather than declaring all equivalent. Sparse index resolves claim IDs and both directions once, queries only known subject/side/opponent buckets and returns fresh arrays. Candidate detail computes pair notes once and shows them once within shared synthesis, preserving source links and text. No arbitrary truncation or score change. QA checks prior generated byte-for-value parity, all disposition counts, all 828 directed activations in 40612 contexts, exact side membership, six multi-opponent Darius rules both sides across all three views and export, real deletion and mutation isolation, all prior fixtures and candidate scoring. Structural inspection counts (not latency benchmark) compare subject scanning with exact bucket work. Full CI pending, no release.


## Multi-mechanism Engine verified and semantic suppression checkpoint

Run 46426114553 SUCCESS, artifact 15380837979, candidate SHA-256 `0007e6be03b5761e40164d3fd68caf8f5a007161cff2fade7d03772d9b60353d`. 11,958 interaction assertions, 414 rules, 411 pair sides, 828 directed activations in 40,612 contexts; zero page errors and HTTP requests in interaction QA. 235,152 subject-scan inspections versus 828 exact bucket inspections are structural counts, not measured whole-app speed. Champion coverage 2,011 checks, 144 reviewed claims, 143 champions, 749 cells without baseline/scoped review. No score change.

Static audit reconstructs all 131 suppressed candidates and exact winner claim IDs, abilities, both advice texts and conditions in `v1c/qa/semantic_suppression_audit.json`. 122 explicit identity matches (Ryze root/slow included in explicit advice), five exact typed overrides (Yi/Jax, Yi/Shen, Rakan/Poppy, Ezreal/Poppy, Kassadin/Poppy), four unresolved conditional variants (Leona and Xin Zhao with Kog'Maw and Varus). Matching identity is not proof of semantic equivalence. Four variants retain full alternative advice in QA ledger, not yet in runtime. Existing output intentionally preserved. Compiler rejects distinct claim/ability suppression and unsupported typed exclusions. Four negative controls and independent 131-row audit wired to existing CI without weakening old checks. Canonical HTML intended unchanged; reproducibility requires CI confirmation. No runtime expansion, gate promotion or release.


## Semantic suppression checkpoint verified

Run 46428632627 SUCCESS, job 141882096128, artifact 15384851424, commit `487bd5d401d50b4dcdd7bdd4c6398cd23ad5726a`, canonical SHA-256 `0007e6be03b5761e40164d3fd68caf8f5a007161cff2fade7d03772d9b60353d`. No gate promotion. Four open variants require explicit delivery semantics: Kog'Maw attack-linked magic is not a separate cast; Varus Blight application and detonation are distinct conditions. Leona mark consumption must not assume extra procs; Xin Zhao defense must retain source-position conditions. Preserve both perspectives and provenance; do not count duplicate wording as a new interaction. These are implementation requirements, not new verified game claims.


## Conditional delivery consolidation candidate

Four existing generated winners retain original reciprocal advice and append explicit attack-linked magic / Blight application versus detonation and source-position conditions. No new relationship count or E3 claim; proc and exact zone behavior remain unverified. Frozen suppression ledger remains historical evidence. Prior generated parity permits only four exact advice suffixes; all runtime view, provenance, rank and membership checks retained. Candidate CI pending.


## P0 verified; P1 research intake

CI 46431282247 PASS, artifact 15384148872, 12090 interaction checks, 40612 contexts, 828 activations, zero page errors or HTTP requests. Four delivery supplements verified as advice, not combat outcomes. P1 queue contains 100 candidate questions grounded in existing claim IDs; no new rule admission. Review source scope, identity overlap, eligibility and exceptions before compilation.


## P1 first admission — 32 conditional relationships

Admit 12 Mundo first-immobilization windows, four Mel invulnerability/finish windows and 16 true-damage/shield planning windows. Explicitly distinguish immobilization versus slow, invulnerability versus projectile reflection, true damage versus shield bypass, and unknown timing/execute eligibility. Existing E3 descriptions only, inference E2, no fresh source review or native combat assertion. Remaining 68 intake questions stay REVIEW_REQUIRED, including suppression removal, isolation classification, resource on-hit consequences and exact execute/shield behavior. No score change. 446 total rules, 892 ordered activations expected. CI pending.


## P1 second admission — 21 conditional relationships

Ten Ekko/Zed return-position/zone windows, one Warwick suppression/channel risk, two Norra/Mordekaiser separation/channel windows, and eight Pyke/Urgot execute/shield checks. Explicit non-equivalence and unknown timing/trigger behavior. Norra return-zone candidates withheld because affected enemy returns, not Norra. No claim that shielding bypasses or prevents execute; no native proc validation. 467 total, 934 directed activations expected; 53/100 intake admitted, 47 still pending. No rank effect. Prior CI pending at submission; current full CI required.


## Super Batch champion workstream

120 new conditional champion relationships: resource-hit-check 28, attack-protection 42, area-control-follow 34, takedown-separation 16. 587 total, 1174 directed activations expected; 2 new role-invalid and 0 self candidates excluded. 81/100 intake admitted as conditional advice; 19 unresolved. Resource check explicitly abstains on actual refund/consumption. No score change or empirical promotion. Full CI pending; loadout and team workstreams follow in the same super batch.


## Super Batch loadout and multi-champion workstreams

21 loadout templates (8 item, 7 rune, 6 summoner spell), four multi-champion templates. Frozen item/rune data E1 with source URLs; spell description review WRstats 7.3g E3 only (https://wrstats.app/en/spells, inspected 2026-11-30), combined with scoped champion E3. Output E2, zero score effect. Only own planned item/rune or explicitly listed spell option; imported effect divergence abstains; no enemy loadout inference. Multi checks require own, known ally and known enemy, contradictory identities removed. Shared selected Draft/Build/Game Plan and export, no new product surface. Full CI pending. Earlier debt deferred, no release.
