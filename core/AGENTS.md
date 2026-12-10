# Rift Core — Project operating contract

## Ownership and communication
- The human Project Owner determines the product objective, scope, major trade-offs and release approval.
- The assisting project manager/technical lead plans, prioritizes, implements within authorized access, validates and reports. Do not imply autonomous work between user turns.
- Communicate with the owner in natural Vietnamese: what changed, why it matters, what remains, blockers and decisions needed. Explain technical terms only when useful.
- Keep docs/PROJECT_STATUS.md and management/backlog.json aligned with evidence. On every continuation, inspect current HEAD, working documents and available CI evidence first; do not assume a prior handover is current.

## Scope and evidence
- Shared Wild Rift facts, rules, patch history, observations, source provenance, schema and validation. No tactical advice, game simulator or champion-specific research application.
- Preserve inherited Core R2 / Ranked 7.3g artifacts, hashes, unknowns and provenance. Do not present inherited data as current or verified.
- Follow sources/registry.json; source access, terms and licensing must be reviewed before ingestion or redistribution. Distinguish source families and patch/region/mode.
- Record conflicts and uncertainty rather than inventing values, silently overriding them or upgrading evidence by source count.
- No client testing claims without actual reviewable client observations. No fabricated metrics, test logs, coverage or release decisions.

## Delivery
- Work in small coherent commits. Prefer a development branch and review for implementation changes; protect published baselines; no force-push or unrelated repository edits.
- Each task needs a measurable acceptance condition, actual evidence, and remaining limitations. Separate implementation, test execution and release eligibility.
- Record priority, status, dependency, blockers, verification evidence and next action. Recheck the repository after writes.
- No downstream pin changes before compatibility checks and approval. No official release before all mandatory gates pass and owner approves.
- Report by milestone, not invented percentage completion. An unknown test status is not a pass.

## Throughput and continuation
- Treat a generic "continue" as authorization to advance the current approved milestone through a coherent batch of ready work, not just one small task. Do not stop after planning, one commit, or a green check if further independent approved work can be completed safely in the same turn.
- At entry, read HEAD, backlog, status, and CI in parallel where possible. Rank by dependency/impact; separate executable work, external blockers and owner-only decisions. Advance independent research, implementation, QA and evidence tracks concurrently where tools permit; never parallelize conflicting writes to the same branch or file.
- Batch related file changes into one coherent commit where practical; use one read-back and consolidated test run for the integrated change. Record tested SHA and actual result. Avoid commits whose sole purpose is duplicating routine status already recorded in a durable report; combine status with the next substantive checkpoint when safe.
- If a task is blocked, document the concrete missing evidence/permission and work on other ready tasks instead of ending the turn. Use synthetic fixtures and reference-only research when raw data reuse is unresolved; do not relax acceptance gates.
- Limit repeated discovery calls, full-file output and polling: fetch only needed material, reuse identifiers, retrieve CI status while other useful work proceeds; if still pending, report it accurately. No claims of background execution between turns.
- Finish the turn at a meaningful tested checkpoint or a genuine tool/time/dependency limit, with a concise Vietnamese report of outcomes, blockers and the next ready batch. No routine owner confirmation or repeated permission requests for in-scope work.

## R2 owner authorization (2026-11-30)
- Owner has authorized internal R2 project operations. Use original private pinned files in place; do not require further routine owner permission. Third-party rights, canonical evidence and release gates remain separate.

## Snapshot architecture
- Core is the target shared factual authoring authority; generated offline snapshots are not independent knowledge sources. Until rights, parity, full consumer gates and explicit cutover approval are satisfied, retain original R2 location and pins. Never replace a consumer legacy adapter with unverified research. Workstream-only migration pilots are allowed.

## Accelerated Core delivery (owner direction 2026-12-09)
- Run five independent research queues (champions, equipment/runes/spells, combat, systems, quantitative) against the existing C1–C4 and RC registry; consolidate one coherent candidate per integrated batch. Do not add a competing roadmap or database.
- Use pinned R2 read-in-place lookup for existing inherited information; no raw export or implicit promotion. Prefer precise source-backed facts and resolve shared dependencies, not record-count quotas.
- Before a commit, regenerate all three existing derived reports with `python -m tools.refresh_research --write` from Core, then run its normal QA. One integrated CI run per candidate, retaining mandatory checks and regression gates; do not disable consumer workflows. Evidence receipts can be folded into the next substantive change where safe.
- Parallelize independent source review and read-only projections; serialize branch writes with expected-head checks. Report by accepted milestone, preserve failures and blockers, no recurring small permission requests.

## Equipment map boundary (owner 2026-12-09)
- C3 equipment research targets Wild Rift standard Summoner's Rift 5v5 only. Do not count or import ARAM, AAA ARAM, Arena, Turbocharged Rift, Unbound Frenzy or other Adventure-mode items, variants, augments or balance values. Check publisher section as well as item name; retain previously recorded historical claims but do not admit ambiguous scope to the strict item projection. Keep patch-specific forms distinct (e.g. Redemption), and do not equate the 175 inherited catalog keys with current shop legality. Use tools.item_rift_scope for strict development lookup; no automatic runtime or pin change.

## Cross-project acceleration (owner 2026-12-10)
- Retain Core knowledge delivery as the primary queue; improve deterministic batch work alongside it within RC-004/008. Reuse the Fundamentals Resource & Token Optimization v1.2 matched-comparison method (Fundamentals commit `1755347e639db23b6992c593aaf749a7343564b6`, `agent-harness/resource/acceptance-v1.2.0.json`). This is a local adaptation, not installation of its engine or expansion of its accepted allowlist.
- Read independent immutable files by exact commit once per bounded batch; reuse only within that scope, retain required source fields and omission boundaries. Never cache current HEAD, CI status, authorization, recovery or write verification. Batch strict item queries with `python -m tools.item_rift_scope --all-catalog --patch 7.3h` from Core; use single-entity lookup when detailed records are needed. The receipt catalog is historical, not live shop legality.
- Measure matched output and actual operation counts separately from latency, API requests and provider usage; no savings claim without the corresponding evidence. Use existing Core tools and native CI, no second scheduler, paid API, local owner computer or ACC production changes. Preserve all consumer gates and serialize writes with expected-head checks.

- Cross-domain reference navigation: use `python -m tools.research_lookup --batch-domain ability champion rune spell mechanic --patch 7.3h --region global --mode standard_balance` for known entity-field pairs; a missing exact scope is not proof of missing game data. Items must continue through strict `item_rift_scope`; the generic ledger is not a map admission mechanism.
- For continuation, reuse the existing backlog `active_development` and the nested `acceleration` receipt (not a second goal registry). Following Fundamentals MWO v0.9 principles, separate knowledge and productivity scopes, retain blocked dependencies, verify live HEAD and exact-SHA CI, reconcile a changed HEAD before any write, use fast-forward expected-head commits, never replay uncertain writes. Keep actual knowledge work primary; do not treat saved state as new authority.
- For all-module CI observation, use a single exact-SHA pull-request run lookup with the four registered workflow identities in the receipt. Require matching head and expected workflows, distinguish pending/missing/failed from success; never equate CI success with release. This is a host read-only observation, not a change to the ACC worker, its registered targets or its production grants.

- Integrated intake: the existing `python -m tools.refresh_research --write` now shares one invocation-local ledger/vocabulary/demand snapshot and one verified R2 pair across report and consumer projection work; the model-demand reference join uses the same ephemeral exact-identity index as batch lookup. No persistent cache, no raw R2 copy, no change to strict item admission. Run the existing native QA; the integrated-refresh test counts actual input reads and asserts unchanged projections.

## External empirical work deferral (owner 2026-12-10)

Owner direction 2026-12-10 — defer all external empirical work (live game client, Practice Tool, manual in-game reproduction, screenshots/replays requiring new collection, actual match outcome, physical-device/owner use tests and external independent gameplay validation) from the active internal development queue until evidence becomes available or owner explicitly reopens it. Do not request routine manual observations or continue synthetic experiments solely to substitute for missing empirical results. Preserve existing observations, conflicts, unexecuted protocols, unknowns and external acceptance gates. Continue source-backed reference research, scope/identity checks, conditional quantitative models, static analysis, automated native QA/CI and compatibility checks; do not infer current truth, activate runtime, alter scoring, promote evidence, waive release gates, or merge main. If an external dependency blocks a slice, retain its precise disposition and advance another independent ready slice without waiting.

- Spell × spell static coverage is complete at `5f75b16f0fc9821b02f50f5075aea2acea949f48` (45 pairs, 178 question dispositions, zero exact-current pair admissions). Do not reopen the static batch solely to chase unavailable gameplay evidence. Apply the same rule to all other Core domains; continue genuinely new source evidence and non-empirical C3/C4 work. Champion-specific cross-interactions remain deferred until the champion phase, per owner scope.

## Owner direction 2026-12-10 — community reference research

Owner authorizes use of publicly accessible community sources for internal Core factual research and conditional arithmetic, including numerical facts where source scope and terms permit. This supersedes the earlier project-level discovery-only restriction for selected facts; it is not permission from third-party rights holders. Use minimal independently expressed facts with exact locators, source-specific patch labels, game/mode boundaries, retrieval date and upstream uncertainty. Keep community references separate from Riot statements, inherited data and empirical verification; never infer exact-current continuity or independent corroboration. No bulk collection, copied descriptions, circumvention, redistribution, production admission, scoring, runtime, pin, main or release changes. Existing source rights reviews and external empirical deferral remain in force.

- Owner correction 2026-12-10: single-item equipment depth remains active before item × rune. Any-reference counts or resolved residual coefficients are not item-level completeness. Track identity/availability, price, complete stat set, recipe/upgrade, all effect components, activation/targets, timing/limits, exceptions/variants and patch continuity separately; distinguish historical/community candidates from exact current and deferred empirical evidence. Do not declare closure while executable single-item source-backed work remains.

- Owner clarification 2026-12-10: completion of internal single-item reference work does not require exact-current confirmation, client tests, or empirical acceptance. Close source research when all executable reference fields are addressed or explicitly source-limited; do not require those external validations to proceed. Preserve unresolved evidence and all release/runtime gates. Single-item work remains active until its actionable depth gaps are handled.

- Owner-supplied Drive client UI captures are now available (2026-12-10); use the [existing intake receipt](evidence/owner_client_tooltip_intake_2026-12-10.json) as the locator index. Review available originals in place for documentary facts; prioritize ongoing single-item depth and reconcile only materially affected existing rune/spell/system claims. Exact identity, patch/mode and visible context are required for scoped admission; partial/cropped UI is not proof of absence, gameplay interaction, or current Ranked legality. Do not redistribute raw images or change Drive sharing, evidence approval, scoring, runtime, pins or release gates. New manual collection and live tests remain deferred.

## Owner direction 2026-12-10 — primary supplied evidence

Owner direction 2026-12-10: owner-supplied client captures and explicit corrections are the highest-priority reference for the same visible field, version and game/mode scope, ahead of publisher, community and inherited reference values. The owner confirms the supplied December 10 client capture set is the latest patch; record this as owner-confirmed current as of that date (project target 7.3h, numeric patch label not visible). Do not require a redundant patch confirmation for this batch. Use other sources only to fill unshown fields, identify variants, and preserve historical or unresolved contradictions. Priority is not automatic canonical admission or gameplay verification; distinguish tooltip from measured behavior, preserve provenance, rights, protected inputs and release/runtime/scoring gates. Do not extrapolate across modes, unseen fields or later patches.
Use the existing intake receipt as the current documentary field-selection reference; do not overwrite historical ledger values or create an alternative runtime database.

- Single-item gap tracking: run `python -m tools.item_rift_scope --item-gap-counter --patch 7.3h --summary-only` from Core; omit --summary-only for per-item cells and named issues. Use the existing closure receipt gap_counter_policy for evidence-backed decisions. Never sum overlapping cells and issues or equate addressed references with exact-current mechanics. Keep deferred empirical details, applicability and ambiguous owner names separate; no closure by reference counts.

- For owner-current documentary field selection use `python -m tools.owner_documentary --summary-only` or `--entity <id>` from Core. The on-demand projection reads existing intake and historical ledger, preserves source pointers and refuses canonical values. Use strict item map/section review and item gap counter separately; no runtime consumer activation. Fields without exact aliases remain documentary-only. Same-client conflict holds apply only to named disputed fields; unrelated visible values remain available. Existing research lookup also accepts --owner-documentary --owner-summary or --owner-documentary --owner-entity <id>.

- `python -m tools.owner_utilization --summary-only` or without summary emits source-linked conditional formulas and existing rune/spell pair component references; calculate only with eligible caller-supplied inputs. Owner-only fields are usable documentary evidence without historical aliases. Source-limited disputes do not block unrelated reference research. No automatic runtime/actual pair result.

- Supplied December 10 source processing is source-bounded: all extracted fields have a preferred documentary, retained dispute, or excluded mode route. Owner-only fields are not missing information merely because a historical alias does not exist. Preserve actual UI selection context and use endpoint arithmetic without level interpolation. Reopen on new evidence, not to force unsupported field equivalences.
