# Rift Suite — Active Development Plan

> **Active priority — Core-first, 2026-12-09.** Owner directs development toward Core; Strategist core feature scope is provisionally complete. Follow [Core roadmap C0–C6](../core/docs/ROADMAP.md) and existing RC backlog. Freeze new Strategist features; preserve candidate and allow bug fixes, demand tracing, compatibility. Labs demand-driven. No client prerequisite for internal development; no rights, scoring, runtime activation, pins, release or main merge. Prior PM/DI sections below are historical sequencing/evidence, not current queue. Baseline `69f48a386450ca5e41d1a5dd08ec94d9f57a4ab6`, three consumer CI workflows passed. Planning only, C0 ready.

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

## Historical handoff (superseded by active development section below)

Read this plan first, then the current module AGENTS.md and release ledger. Verify live main/branch heads before action. Begin PM-00, then bounded PM-01 and PM-02 planning. This planning commit changes documentation only. No implementation, new CI execution or production release acceptance is claimed by this document.

## Current prematch checkpoint index (LC-08)

LC-05C retained as exact internal candidate; LC-06 structural pilot frozen; LC-07 technical readiness review closed with release blocked. LC-08 bounded decision attribution is recorded under [current evidence index](audit/lc08/EVIDENCE_INDEX.json) and [root cause review](audit/lc08/ROOT_CAUSE_REVIEW.md), including [analytical observations](audit/lc08/FACTORIAL_OBSERVATIONS.json) and [practical acceptance protocol](audit/lc08/PRACTICAL_ACCEPTANCE.md). This index is scoped to the development branch; it does not change the roadmap, authorize ranking changes or activate any runtime. Human/device/rights/independent strategic acceptance remain open; no release or main merge.

## Completed technical execution — PM-QUAL-01 (2026-12-09; original plan retained)

The next objective is practical product qualification, not another broad audit, framework, cleanup campaign or intelligence expansion. Continue from [the single goal checkpoint](audit/product-qualification/GOAL.json). LC-05C engineering acceptance retained; LC-08 final CI [48125021780](https://github.com/khoa412729/Rift-suite/actions/runs/48125021780) observed success, including factorial reproduction. The original acceptance file retains its historical authorship state. See [initial actual UI smoke](audit/product-qualification/BASELINE_SMOKE.json). The new branch is preparation only until evidence-backed repairs occur; no runtime/scoring/gate changes. Existing PM-00–03 evidence is reused, not restarted. Physical/human/rights gates are unchanged. Work through ready tasks in the current authorized turn; no routine request for “continue” at intermediate checkpoints. No claim of background activity.

## Active development — Decision Intelligence (DI-01–06, 2026-12-09)

**Status: internal development continues without native client evidence by owner direction (2026-12-09); DI-01–05 bounded research and technical comparisons available, internal DI preview in development; production DI-06 admission remains gated.** This section supersedes previous sequencing instructions, not historical evidence or release gates. PM-QUAL-01 Q0–Q5 technical scope is complete ([acceptance](audit/product-qualification/Q5_ACCEPTANCE.md)); external owner/device, independent strategy/client evidence and rights/authorization remain open. No claim of release, semantic acceptance or empirical efficacy.

### Objective and scope

Evolve Strategist from heuristic-heavy recommendation toward mechanism-, evidence- and context-driven prematch decisions. Retain calibrated or explicitly bounded heuristics for uncertain/unobservable variables; zero heuristics is not an objective. Preserve the standalone offline Draft/Build/Game Plan product and save schema 91. Keep the qualified HTML from tested commit `6bc50d8bb9cc3a7b172968241e0e97824f2fa648` (SHA-256 `9fc8d7570b14cc01e29df1d472498e27a4697c4eb0d2d515e5957b9437f4b3a0`) as comparison baseline. Roadmap parent `3f72a5bbf94ec1567177036c99556d6d770928d8`. Preserve main, current scoring, protected R2 inputs, existing permissions, native gates and module ownership. No silent patch/pin upgrade, cross-runtime activation, new engine duplication or automatic merge/release. Any production scoring/data admission must be separately evidence-backed and authorized.

### Ordered roadmap

| ID / state | Work and deliverable | Exit criteria / dependency |
|---|---|---|
| DI-01 — PARTIAL | Knowledge Readiness: verify inherited 7.3g patch scope, dated CN Master+ meta versus intended Global Ranked scope, roster, item/rune legality and permitted source availability; prioritize 631 gaps by actual Draft/Build/Game Plan decision impact. Distinguish absent, inferred, reviewed, explanation-only and decision-active knowledge. | Reconciled source/pin inventory, decision-linked gap priorities and predeclared pilot questions with permitted evidence. Report unavailable sources and patch uncertainty; do not refresh protected data automatically. |
| DI-02 — PARTIAL | Mechanism Intelligence: reuse LC-06 atoms, existing interaction compiler/templates and LC-08 traces; express conditions, targets, timing, exceptions, counterplay, synergy and uncertainty. | Scoped semantic/source review plus positive, negative and counterexample fixtures; traceability from source to intended decision; unresolved mechanisms remain unadmitted. Requires relevant DI-01 findings. |
| DI-03 — PARTIAL / MODEL TEST PASS | Analytical Integration: reuse existing Laboratory helpers and Yi Lab scenario API where supported for damage, effective HP, uptime, cooldown, resource, economy and power-spike questions. Research-only outputs first. | Explicit assumptions, units, validity domains, reproducible comparisons, sensitivity/error analysis; distinguish synthetic tests and actual client observations. Requires supported DI-02 mechanics; never treat simulator output as ground truth. |
| DI-04 — INTERNAL SHADOW QA PASS / PRODUCTION GATED | Shadow Decision Engine: offline QA-only comparison of existing decision logic and evidence-backed alternatives, preferably by adapting existing runners and analytical functions rather than building a second production engine. | Matched contexts, predeclared intended deltas, traceable reasons, uncertainty handling and unchanged live ranking/build/game-plan outputs. Requires supported DI-02/03 evidence. |
| DI-05 — INTERNAL TECHNICAL PASS / INDEPENDENT EFFICACY OPEN | Decision Validation: preserve original 24/18/8 fixtures and their failures; predeclare independent holdouts, counterexamples, sensitivity tests, client evidence and owner practical workflow assessment. | Demonstrate comparative value on agreed independent criteria, no regression in legality, compatibility or usability. Distinguish technical parity, strategic judgment and empirical outcome. Missing independent/client evidence remains an explicit blocker, not PASS. Requires DI-04. |
| DI-06 — INTERNAL PREVIEW / PRODUCTION GATED | Hybrid Strategist: selectively admit validated mechanisms and models, retain bounded fallback heuristics and remove superseded logic only after reachability/compatibility review. | Explicit owner approval for scoring/data/runtime changes; native build/regression, exact intended deltas, rollback, practical acceptance and all existing gates. Requires DI-05; release and main merge separately authorized. |

### Pilot and division of responsibility

Start with Galio (magic-defense context and own/ally protection, H02), Braum (peel/interception, interruptible versus non-interruptible access, H04), Kog'Maw (anti-frontline damage versus attack denial and uptime, H05), and Master Yi (reuse supported Yi Lab research methods for timing, proc, access and reset). Preserve original benchmark expectations; do not assume each failed hypothesis is correct or force a preferred ranking. Reuse [LC-08 attribution](audit/lc08/ROOT_CAUSE_REVIEW.md), [LC-06 pilot](audit/lc06/ACCEPTANCE.json) and existing specialist templates. Expand only when a demonstrated pilot method transfers to a concrete decision need.

Core owns knowledge/provenance within current authority boundaries; Laboratory owns analytical/simulation research; Yi Lab owns specialized mechanism research; Strategist owns actionable prematch decisions. Fundamentals v3.2 provides host-operated coordination and QA/recovery methods via its existing cross-project integration receipt; no new runtime dependency, duplicated registry or autonomous background agent. Do not promote Core to canonical R2 authoring or connect module runtimes without existing approvals.

### Outcome metrics and execution

Observed baseline from [qualification evidence](audit/product-qualification/Q4_EVIDENCE.json) and [full regression CI](https://github.com/khoa412729/Rift-suite/actions/runs/48145917905): 143 x 16 = 2,288 knowledge cells, 1,657 with baseline or scoped review (72.4%, not full verification), 631 missing both, 262 E3 claims, 0 E4, 587 interaction relations; original editorial 24/24, holdout 15/18, diagnostics 0/8. No verified empirical outcome or human timing. Track decision-impact coverage, mechanism/evidence contribution, residual uncalibrated heuristic reliance, independent comparative quality, user time and errors; define measurement and acceptance criteria before evaluation, not after seeing results. Claim/test counts are supporting indicators only.

Start DI-01 from the live development branch and module AGENTS.md. Read relevant evidence only; do not repeat completed LC/PM audits or create competing roadmaps. Work through authorized ready tasks in dependency order within each execution turn; commit coherent changes, test, read back CI/evidence and verify checkpoint/rollback. If one slice is blocked, continue independent ready slices; request owner input only for genuine external evidence, rights or scope approval. Retain PM-QUAL practical acceptance in parallel when owner/device evidence is available. No promise of background execution. Stop when no authorized ready tasks remain and report concrete blockers. Roadmap publication alone does not execute DI-01 or change gates.

### DI-01 observed readiness slice (2026-12-09)

[Readiness evidence](audit/di01/READINESS.json) and [decision-linked priorities / DI-02 pilot questions](audit/di01/REVIEW.md) reproduce the 631 gaps and exact pinned inputs, identify the dated roster exclusion and CN-to-Global limitation, check selected Ranked patch values and separate conditional mechanism candidates from scoring. Partial only: current client roster/legality, source independence, regional meta and semantic validation remain unverified. Existing tests and gates are unchanged; new host checks are recorded separately from CI. No production changes.

### DI-02 / DI-03 bounded execution slice

[Mechanism review and predeclared counterexamples](audit/di02/MECHANISM_REVIEW.json) record community/publisher reference cross-checks for the four pilot champions, with unresolved conditions and numeric conflicts retained. The existing Yi Lab scenario API is used by [a single matched access sensitivity test](../yi-lab/tests/test_di_access_sensitivity.py); actual CI has now passed and results were read back from the job log. This does not satisfy DI-02 or DI-03 exit criteria, or authorize DI-04 ranking comparisons. No runtime activation, pin changes or scoring changes.

### DI-01–03 execution receipt

[Execution evidence](audit/di03/EXECUTION_EVIDENCE.json) records the tested SHA/tree, actual CI and sensitivity rows including input/result hashes, unchanged Strategist benchmark outcomes, and exact off-ref rollback rehearsal. The published roster differs from the pinned roster by Rek'Sai; the 39 minor rune names exist in R2, but Nimbus Cloak is in Sorcery row 3 in Strategist versus Resolve row 3 in Laboratory's provisional reference. Preserve the conflict and request native confirmation rather than silently modifying either module. Yi Lab's 339 tests passed, but release remains blocked. No independent strategic superiority or client validation. The next admissible work is targeted pilot condition validation and permitted evidence acquisition; do not admit shadow rank alternatives without supported DI-02/03 evidence. This receipt commit is documentation only, not the tested SHA.

### DI pilot 01 — Master Yi, conditional attack delivery

[Predeclared paired action experiment and current-output trace scope](audit/di03/YI_TARGET_CHOICE.md). Reuse existing Yi Lab and Strategist QA; no second decision engine. Distinguish a target that denies attacks from one that merely retaliates, and retain expiry, no-guard, inaccessible and unknown controls. Existing live advice is not an automatic target-selection policy. Both existing CI workflows completed successfully; see execution evidence below. DI-04 rank admission remains dependency-blocked.

### DI pilot 01 observed results and Kog'Maw transfer

[Execution receipt](audit/di03/YI_PILOT_EXECUTION.json): 340 Yi Lab tests, 43 Strategy CI steps, actual matched action observations and actual prematch output readback. Existing advice already includes conditional access; no fabricated automatic target-selection baseline. Kog'Maw [component probe](audit/di03/KOG_COMPONENT_REVIEW.md) independently ran seven exact-source host cases, not full Lab CI or client evidence. Model-level counterexamples support conditional delivery/retaliation and prohibit unconditional switching or anti-tank ranking. No DI exit or score admission. Next evidence needs: patch-scoped native client observations (attack eligibility/Q refund, dodge/retaliation, AS-slow exceptions, W coefficient), independent strategic review and applicable source rights; Galio/Braum remain open. Do not duplicate model or broaden audit without concrete decision value.

### Four-pilot conditional shadow preparation

[Research-only comparator and predeclared defense/condition fixtures](audit/di04/FOUR_PILOT_SCOPE.md) exercise actual current advice plus explicitly supplied hypothetical states, not live inference or alternative ranking. Galio/Braum use generic Laboratory shield/reduction/resistance tests; E interception geometry remains unsupported. Prior Yi/Kog models reused. Nimbus correction: Lab applies the existing owner-authorized Sorcery row 3 runtime override; historical pin/source conflict remains, but no current provisional runtime discrepancy. CI pending; DI-02/03 exit and DI-04 rank acceptance remain open.

Temporal refinement: separate Braum W active defense from previous arrival and R approach interruption from post-arrival control; 46 matched shadow rows instead of 42. Preserve first candidate and its execution history.

### Four-pilot conditional shadow execution — observed

[Execution receipt](audit/di04/FOUR_PILOT_EXECUTION.json): both candidate iterations completed all three existing CI workflows; final shadow 46 matched cases, 960 truth controls, 8 draft contexts, Strategy 43/43 steps, unchanged 24/18/8 outcomes and HTML. Laboratory 6/6 suites, 111 finalization checks; both downloaded ZIPs verified against GitHub SHA-256 and generic defense outputs exactly equal. No rank alternative admitted: current Strat already includes contextual caveats, and hypothetical live facts are unavailable prematch. DI-04 technical conditional advice slice passed; rank comparison and DI-05 independent/client/owner validation remain open; DI-06 approval remains required. Correct Nimbus runtime interpretation per scope note. No scoring/runtime/pin/gate changes. Evidence receipt is documentation-only after the tested commit.

### Prematch-only decision review slice (DI-04/05 preparation)

[Predeclared policy and observability scope](audit/di05/PREMATCH_REVIEW_SCOPE.md): compare actual legal candidate pairs, record both candidates' reviewed evidence, and flag unstable pair preference via arithmetic sensitivity of existing score groups. 20 contexts, 120 observations. No post-draft facts, new weights, causal inference or rank admission. The previous holdout's relative-gain criterion is not a winner-accuracy metric. Technical CI pending; independent efficacy and client/owner gates remain open.


### DI prematch review slice — execution receipt

[Prematch review evidence](audit/di05/PREMATCH_REVIEW_EXECUTION.json): 20 contexts, 120 observations, 90 stable under tested component masks, 6 review-both, 12 unknown-context, 12 only-eligible. Three distinct review-both cases (mirrored) concern Kog'Maw vs Miss Fortune. All existing CI workflows PASS on tested tree; downloaded artifact verified. No changes to scoring, runtime, release gates or original 24/18/8 benchmark results. The research-only shortlist is not an independent efficacy result or a rank correction. Do not continue accumulating synthetic tests in lieu of authorized client/independent evidence. Remaining DI-05/06 admission is blocked by those external inputs and explicit approval.

### Owner direction — client evidence deferred for internal development (2026-12-09)

[Scope and acceptance](audit/di06/INTERNAL_PREVIEW_SCOPE.md). No client available: do not block internal research, implementation or technical QA on native game observations. Preserve all existing release gates and evidence labels, no empirical/independent claim. First separate offline DI preview reuses existing Quick Draft rank and specialist advice with a top-two review. No scoring, protected input, qualified artifact or production runtime change. CI pending. Prior historical blocker statements remain correct for production admission, not for internal work.

### Internal preview — first delivered candidate and next implementation

First preview CI 48207799215 PASS 43/43; 60 offline contexts, rank and picked-decision exact parity, artifact 16239910683. Lab and Yi Lab PASS. [Contextual alternatives](audit/di06/CONTEXTUAL_ALTERNATIVES.md) extends the internal preview to show source-backed Galio/Braum/Kog'Maw alternatives outside the current top five; no score adjustment, no duplicate top-five rows, no risk-only promotion, explicit trade-offs. Native client data deferred for internal development. This replaces the old dependency-blocked interpretation for internal DI work only. Candidate CI pending.

### Roster-wide transfer — end pilot-centric development

[Scope and observed host results](audit/di06/ROSTER_WIDE_TRANSFER.md): the four initial pilots are regression controls, not the development focus. Reuse 587 existing reviewed/compiled pair relations across all 143 legal roster identities; structural graph covers 106 participants, with 72 positive-pair candidate identities across all five roles under conservative direction-aware policy. 37 lack pair relations; prioritize decision-impact gaps rather than assume full knowledge. Fix failed prior CI full-roster fixture pool bonus, test non-pilot alternatives and preserve rank. Internal preview only; canonical CI pending. Continue by decision and capability across roster; no game client required.

### Core-first C0/C1/C2 first implementation

[Core candidate evidence](../core/knowledge/consumer_demand.json). Full nominal roster projection; 199 capability references identity-checked, explicit alias and unresolved boundaries; 13 new unversioned Riot reference-only ability rules. Fundamentals v3.2 protocol adopted as host method, not duplicate runtime. Native CI pending. No production activation.

Core C0 scoped demand projection passed native Core CI 48217870389 (131 tests), reference ZIP verified. Continue C1/C2 shared mechanism research rather than repeated audit; 8 additional rules and explicit composite parent associations in new candidate, CI pending. Preserve 7.3g scope, no release.

Core first C0–C2 batch verified: Core CI 48218384347, 133 tests; 479 reference records, exact rollback and protected paths verified. C1/C2 remains partial. [Receipt](../core/knowledge/consumer_demand.json).

Core C2/C3 reference batch: 493 records, Core CI 48223177989 PASS (134 tests). First C4 candidate: 12 typed historical parameters across five Lab demand slots; 505 records. See [receipt](../core/knowledge/consumer_demand.json). Full formula queue unchanged, new candidate CI pending. No runtime or release change.

C4 first numeric reference batch: tested a080a7d, Core QA 48223600779 PASS (135 tests); 505 records, 86 nominal slots with reference, 24 rule identities. CI-built 23-file bundle passed integrity checks, outer digest observed from GitHub metadata, not independently downloaded. Rollback tree reconstructed exactly to 35b0374 without moving a ref. Consumer CI at readback: Suite strategy QA in_progress; Suite Yi Lab QA success; Suite laboratory QA in_progress. No gameplay or release admission. Remaining work: 12 shared rule gaps, 53 item/20 rune rule gaps, 66 complete formula-reference identities, and unresolved identity/patch scopes. Evidence-only checkpoint.
