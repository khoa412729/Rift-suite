# Rift Suite — Active Development Plan: Prematch-first

**Decision date:** 2026-12-08  
**Status:** ACTIVE DEVELOPMENT PRIORITY; planning only, no product release or runtime authorization.  
**Baseline main before this decision:** `6f613fe2d074fe2b5a9391d58fd5acefa55d5038`.

## Product charter

The owner originally wanted a single standalone HTML UI that helps with Wild Rift prematch decisions. Rift Strategist is the primary deliverable. Optimize practical personal use during Ranked champion select: pick/ban, counter/synergy, legal rune/spell/build choices, concise threats and game plan. Aim for a complete 30–60 second workflow; this is a proposed UX target, not a measured result. Keep offline operation, no live game automation, no external runtime dependency. Retain advanced analysis behind progressive disclosure. Preserve the existing v1c implementation and save schema 91; prefer incremental change over a rewrite. The actual target device(s), champion pool and preferred modes should be confirmed during usage assessment, not guessed.

Core remains Knowledge & Evidence; Laboratory remains Simulation & Experimentation; Yi Lab remains specialized mechanism research. Their technical development is demand-driven by concrete Strategist decisions, not a requirement to finish four products. Retain independent engines, current authority and the existing roadmap as historical engineering context. No Gen II rebuild, mandatory plugin platform, or broad new infrastructure program.

## Preserved checkpoints (observed 2026-12-08)

- Main: Foundation Round 01–10 merged; [historical roadmap](audit/round10/roadmap.json).
- [D0](https://github.com/khoa412729/Rift-suite/tree/4e755b744b734f7c67a0adcf20c21b53bd07a90b): audit/test-only, structural inventory; no full semantic equivalence.
- [D1](https://github.com/khoa412729/Rift-suite/tree/ab5b21ec4387f8a848db3629a80a67e64c406b88): bounded exit, semantic extraction not approved, direct-final-R2/installer bypass blocked.
- [D2](https://github.com/khoa412729/Rift-suite/tree/cc7f1adbc086125d62d0f51bc25274db0597932c): exact isolated projection rehearsal; [CI](https://github.com/khoa412729/Rift-suite/actions/runs/48038548334) success. No activation.
- [D3 characterization](https://github.com/khoa412729/Rift-suite/tree/227043d5bd832f1075d7b6b9ec7f43bb35540f64) and [D3 candidate](https://github.com/khoa412729/Rift-suite/tree/5d3fa672422acf5e01c94aae47a72c652effe732): TECHNICAL_D3_ACCEPTED_SCOPED_CANDIDATE_ONLY. [Final acceptance](https://github.com/khoa412729/Rift-suite/blob/5d3fa672422acf5e01c94aae47a72c652effe732/docs/audit/DECOUPLING_D3_FINAL_ACCEPTANCE.json), [integration CI](https://github.com/khoa412729/Rift-suite/actions/runs/48044333706). Two-helper numerical consolidation, scoped parity and rollback; not full L1 or TD-10/14/15/25 closure. Native T02 dispatch tested; historical cross-engine T02 unsupported. Candidate not merged to main.
- [D4 readiness](https://github.com/khoa412729/Rift-suite/tree/e1115acdcdffc904101c8f7ba2593c5bae225e56): metadata-only review; [CI](https://github.com/khoa412729/Rift-suite/actions/runs/48047732264) success. O1/O2 blocked, O5 not approved, field approvals 0, reviewer approvals 0, transfer not completed, activation false, governed rollback not run, release blocked. Preserve this checkpoint; do not cut over.
- D5 removal deferred; original ownership policy defines D0–D5, not D6. Any additional decoupling work is deferred unless tied to an explicit product need.

Freeze broad D3 expansion, D4 implementation/activation and D5 deletion. Do not delete branches, overwrite evidence, force-push, auto-merge a D3 candidate or change the historical audit results. Before any new task, reconcile live branch heads, exact evidence and possible parallel work. This plan records priority; it does not cancel a running job or control another chat.

## Product workstreams and order

| ID | Work | State | Acceptance / deliverable |
|---|---|---|---|
| PM-00 | Product reset and baseline reconciliation | NEXT | Read exact current main and candidate refs; reconcile Strategist batch G and artifact identity with S1; preserve baseline HTML/hash, existing UI/decision outputs, save 91, regression and holdout fixtures. Map functions to keep/simplify/defer; no runtime edits in this assessment. |
| PM-01 | Prematch Decision Intelligence Audit | PLANNED | Trace representative and high-impact pick/ban, composition, build/rune/spell, threat and macro decisions from UI to input data, active heuristics, provenance, conditions and uncertainty. Classify decision-active knowledge vs explanation-only vs intentional copies vs unresolved; prioritize gaps by user decision impact. Predeclare practical fixtures and stop after bounded, actionable findings; no arbitrary weight tuning. |
| PM-02 | Prematch UX Consolidation | PLANNED | Baseline exact HTML in actual file-origin browser, Quick 5v5 and S-draft flows, partial/full draft, mobile-sized and desktop viewports. Measure elapsed time, actions, scrolling and errors; distinguish automation timing from human/device timing. Improve compact board, search/continuous input, shared context, rune/spell-first Build, quick briefing and advanced disclosures. Preserve existing visual identity unless evidence supports change. Presentation-only first; exact decision/build/briefing semantics and save/import/export compatibility unless separately reviewed. |
| PM-03 | Practical Decision Benchmark and targeted improvement | PLANNED | Keep 24 original and 18 holdout hypotheses and eight failed diagnostic expectations; reconcile H02/H04/H05 without changing expected outputs after seeing results. Add predeclared independent editorial cases for incomplete draft, flex, ally/enemy ambiguity, anti-dash/attack denial, survivability, resource constraints, multi-threat and personal pool. Separate structural legality, reproducibility, strategic judgment and actual match outcomes. Only make targeted changes with reviewed evidence, regression, explicit intended deltas, rollback. No fabricated win probability or client evidence. |
| PM-04 | Personalization and practical acceptance | PLANNED | Use existing champion pool/mastery and preference features before adding new ones; measure user workflow on actual target devices. Test offline file-origin, persistence/fallback, import/export, partial picks, editing and keyboard/touch accessibility. Verify actual candidate SHA and CI. Report missing device/client tests honestly. Existing compatibility and release gates remain binding; internal candidate is not public release. |
| PM-05 | Demand-driven maintenance | DEFERRED | User feedback, patch relevance and bounded fixes only. Expand Core/Lab/Yi Lab only when a reproducible Strategist decision gap identifies the necessary research. |

PM-00 precedes PM-01 and PM-02. After PM-00 baseline, intelligence audit and presentation design may proceed in parallel on separate scoped branches. Predeclare PM-03 fixtures before decision changes; integrate only when acceptance passes. PM-04 follows accepted UX/intelligence changes. No requirement to exhaust every champion/field or close unrelated debt before reviewing an internal prematch candidate. New changes must still meet all applicable native quality and governance requirements.

## Known Strategist baseline and limitations

Main artifact: `strategy/Rift_Strategist_v1c_internal.html`, Git blob `d2e36eda9389a078c67cffdc30b1e25aa2065326` at the observed baseline. Source: `strategy/v1c/src`. Existing Draft, Build, Game Plan and Data views, Quick/S-draft, progressive picks, personal pool, adaptive build, spell/rune/skill order, mission/threats and export. Archived 390px QA screenshots are 3064/2055/2771px tall for Draft/Build/Game Plan; historical captures, not fresh usability results. Default S-draft depth 2; duplicate role/side controls and full briefing above board are source-reviewed candidates, not measured performance defects.

143 champions × 16 knowledge dimensions, 279 claim records (17 E1, 262 E3, 0 E4), 271 WildRiftFire source entries. E3 is scoped source review, not empirical certainty or permission. The release ledger's last fully verified depth batch F has 209 reviewed claims, 684 cells without baseline or scoped review; G appends 53, expected 631 gaps, requires exact candidate reconciliation. Verified 587 interaction pairs (122 explicit, 465 generated); generated relations not independent match evidence. Meta snapshot CN Master+ dated 2026-11-27, inherited 7.3g. Do not silently generalize to current Global Ranked. Verified editorial 24/24 and 15/18; H02 Galio, H04 Braum, H05 Kog'Maw remain open; eight single-slot diagnostics fail. No empirical win-rate claim. Physical device and rights blockers remain.

## Lean delivery policy

- Keep GitHub as the durable technical record. This file is the current priority index; do not create competing roadmaps or rewrite immutable Foundation/Decoupling checkpoints.
- Use Product Design for UX assessment, GitHub/CI for reproducible engineering, research plugins for permitted targeted source review, spreadsheets/Data for independent models where useful, Drive for authorized original evidence only. Optional tools are development aids, never runtime dependencies. Defer private plugin/product portals unless actual user need justifies them.
- No new raw R2 copies, source ingestion/distribution outside approved scope, silent pin changes, canonical transfer, consumer runtime activation, release gate weakening, fabricated measurements, unsupported evidence promotion or arbitrary ranking changes. Source concentration and preliminary restricted/unresolved rights are review blockers, not licenses. Maintain protected foundation, all native contracts and rollback. Scope any ranking/data change separately against admitted evidence.
- Existing Round 10 roadmap remains historical. S1 maps to PM-00/01; S2/S3 to PM-01/03 as needed; S4 to PM-04 under unchanged gates. C1–C5, L1–L4 and Y1–Y4 are retained, not auto-closed; reopen work only with a named decision gap, acceptance criterion, source scope and owner approval where required. O1–O5 and all native release blockers remain binding.
- Before each work slice record baseline SHA, explicit scope, expected behavior, test plan and rollback. After work record exact tested SHA, observed CI/results, unresolved findings and limitations. No broad audits merely to increase coverage counts.

## Handoff

Read this plan first, then the current module AGENTS.md and release ledger. Verify live main/branch heads before action. Begin PM-00, then bounded PM-01 and PM-02 planning. This planning commit changes documentation only. No implementation, new CI execution or production release acceptance is claimed by this document.

## Current prematch checkpoint index (LC-08)

LC-05C retained as exact internal candidate; LC-06 structural pilot frozen; LC-07 technical readiness review closed with release blocked. LC-08 bounded decision attribution is recorded under [current evidence index](audit/lc08/EVIDENCE_INDEX.json) and [root cause review](audit/lc08/ROOT_CAUSE_REVIEW.md), including [analytical observations](audit/lc08/FACTORIAL_OBSERVATIONS.json) and [practical acceptance protocol](audit/lc08/PRACTICAL_ACCEPTANCE.md). This index is scoped to the development branch; it does not change the roadmap, authorize ranking changes or activate any runtime. Human/device/rights/independent strategic acceptance remain open; no release or main merge.
