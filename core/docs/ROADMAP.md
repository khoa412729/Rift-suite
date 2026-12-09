# Rift Core — Core-first knowledge development

**Decision 2026-12-09: ACTIVE.** Baseline Suite `69f48a386450ca5e41d1a5dd08ec94d9f57a4ab6`. Owner shifts development priority to Core after Strategist's core feature scope is provisionally complete. This is planning, not empirical evidence, canonical ownership transfer or release. Existing M0–M7 and RC task IDs remain; previous roadmap preserved below. Suite is the active repository.

## Objective and boundaries

Build shared, patch-scoped factual knowledge for champions, abilities, equipment, runes, spells, combat interactions, map/objectives/economy and rules. Core owns facts and provenance; Strategist owns tactical decisions and scores; Laboratory and Yi Lab own numerical models and simulation. Freeze Strategist feature expansion; allow bug fixes, demand tracing and compatibility work. Labs are demand-driven. No duplicate database/engine, UI, automatic runtime link, change to scoring, R2 pins, save 91, permissions or release gates. No game client available: defer native observations for internal development; never call reference/model results client verification.

## Starting inventory — recorded, not newly verified

- Core: 458 research records, 252 reported changes, 242 fields/12 domains; 119 records labelled 7.3g, 29 standard-balance Global, zero exact Ranked Global, zero canonical/client-verified values (30 Nov audits). 19 registered sources; reference-only policy, field approvals empty.
- R2: 143 knowledge champions, 715 nominal slots, 144 stats/ability entries (Rek'Sai mismatch), 175 item and 52 rune keys (not legality). Formula slots 62/715; cooldown present 561, cost 487, range 3, CC 9, duration 18. Presence is not correctness; multi-part abilities and N/A require explicit denominators. Read original pins at laboratory/core, no copy.
- Strategist demand: 143 × 16 = 2,288 cells, 631 without baseline/scoped review; 587 existing pair relations, 106 participants, 37 without pair relations; 279 claims (262 E3, 17 E1), none E4. These are distinct inventories, not 631 missing Core facts. Tactical judgments are not automatically Core facts. Reuse LC06/DI01, no new ontology or competing graph. All three consumer CI workflows passed at baseline; not Core release acceptance.

## Execution order — existing RC registry

| Batch | RC tasks | Deliverable and acceptance |
|---|---|---|
| C0 — Baseline & demand | RC-004, RC-006, reuse RC-019 | Read pins in place; refresh existing inventory tools; map consumer factual dependencies to field/entity/scope/source and present/unknown/conflict/N/A. Prioritized queue with denominators by domain, champion/role and consumer; identify duplicates and upstream mirrors. No repeated foundation audit. |
| C1 — Identity, scope & patch | RC-005/007/009; preserve RC-012 | Resolve alias/slot/form/component identity and Ranked/ARAM/AAA, Global/CN, historical/target patch distinctions. Reconcile patch lineage and roster/asset availability references; retain disputed values. Extend current schema only for missing semantics with positive/negative checks. |
| C2 — Roster-wide mechanisms | RC-005/007/008 | First pass every pinned champion and nominal ability slot, then forms/sub-abilities where applicable. Delivery, damage type, targets, scaling, CC, access, immunity, shields/healing, resource, cooldown, timing, proc/reset. Reuse LC06 atoms and existing reviewed factual portions with exact locator; retain tactical text in Strategy. Work by shared mechanism family across five roles, not fixed pilots. Typed records, provenance, conditions/exceptions, unknown/N/A and validation. |
| C3 — Equipment, runes, spells & combat rules | RC-005/007/008 | Classify all R2 keys against target availability/legality references: aliases, tier, recipe, price, stats, effect conditions, stacking, exclusivity, limits/exceptions. Separate damage/resistance/penetration, shields/heal, attack/proc order, movement/CC, cooldown rules. Preserve BORK/Lethal Tempo conflicts; RC-018 client protocol deferred. |
| C4 — Numerical/system knowledge | RC-007/008 | Missing coefficients, rank, base/growth stats, range, duration, cost and timing required by consumer formulas. Units, target types, event order, level/rank and validity scope; unknown is not zero. Map/economy/objectives/vision/waves/respawn follow high-impact combat gaps, earlier where demand warrants. Existing Lab/Yi Lab API for bounded analytical consistency, not empirical truth. |
| C5 — Consistency & reference snapshots | RC-009/010/020 | Reuse readers/build_reference and snapshot contracts. Reconcile aliases, duplicate source families, contradictions, scope and dimensional validity. Deterministic reference-only artifact, exact hashes, unsupported/unknown/conflict disposition, consumer read-only adapter tests, exact rollback. Reuse D2/D3 evidence; no activation or authority transfer. |
| C6 — Consumer readiness | RC-010/011/020 | Offline compatibility, exact baseline behavior parity, traceable candidate factual deltas, unresolved risks. Return research candidates to Strategist/Labs. Internal readiness distinct from production: rights/field approvals, independent review, native gates and owner authorization remain necessary. |

C0 first. C1–C4 can proceed in independent slices after scope/identity preconditions; do not wait for unrelated gaps. C5 follows usable slices; C6 after reference and compatibility evidence. RC-002/003 remain blocked for raw copy/rights and RC-018 for client; none prevents authorized internal read-in-place work. C0–C6 are execution batches, not a new registry or replacement release gate.

## Useful progress

Each batch must improve a named factual consumer dependency. Measure unique entity×field×scope (slot/component as applicable), with applicable denominator, inherited/documented/inferred/observed/reproduced/disputed/unknown categories, source family and consumer eligibility. Distinguish present, model-ready and admitted. Report roster/five-role breadth, asset/rule families, conflict disposition, and which decision/model input is answerable. Target complete disposition of all in-scope entities, not 100% verified numbers or all pair combinations. Prioritize legality/correctness impact, shared reuse and reduction of unsupported inputs; no invented percentage completion, speculative relations or test-count goals.

Use current knowledge contract, field validation and evidence kind; exact source/locator, date, patch/region/mode, upstream, units/conditions, limitations, permitted use. Mirrors count once. Minimal original reference summaries only; no bulk scrape/copy, inferred permission, or automatic evidence promotion from agreement/simulation/CI. Keep historical patch facts. Reuse reference_reader/research_lookup conflict and exact-scope behavior. Fix source/identity/scope defects before expanding affected data.

## Working protocol

Continue initially on `dev/prematch-decision-intelligence`, preserve prior candidate and draft PR #5; no merge main. Read live HEAD, root/Core AGENTS, roadmap, PROJECT_STATUS and backlog. Execute coherent ready batches without routine confirmation, use Core CI (unittest, baseline, knowledge, evidence, patches, research, quality, reviews, field presence, snapshot, read-in-place, reference bundle); focused additional tests only for new functionality, relevant consumer regression if reference contract changes. Record actual CI/hash/rollback and decision-linked delta; update existing status/backlog, no competing tracker. No background execution promises. Continue independent work when one slice blocked.

**First ready batch: C0, then C1 and C2 highest cross-consumer demand.** Planning only; no claim these executed.

---

## Historical M0–M7 roadmap (preserved)

# Lộ trình Rift Core

Mục tiêu: một kho tri thức Wild Rift đa nguồn, có thể truy xuất bằng chứng, quản lý theo phiên bản và dùng chung cho các ứng dụng độc lập.

| Mốc | Kết quả cần đạt | Điều kiện nghiệm thu |
|---|---|---|
| M0 — Khởi động | Phạm vi, vai trò, danh mục nguồn, công việc và tiêu chuẩn báo cáo | Tài liệu tồn tại, đọc lại được, 17 nguồn đã đăng ký; chưa tuyên bố đã thu thập |
| M1 — Bảo toàn nền dữ liệu | Nhập Core R2 nguyên trạng từ Rift Laboratory, chốt phiên bản nguồn, thống kê độ phủ | Hai tệp gốc có SHA-256 trùng bản nguồn; mọi thiếu sót được ghi lại |
| M2 — Chuẩn hóa tri thức | Định danh tướng, kỹ năng, đồ, rune, cơ chế; mô hình bản ghi và bằng chứng | Schema có phiên bản, kiểm tra dữ liệu hợp lệ và không làm mất dữ liệu kế thừa |
| M3 — Nguồn và đối chiếu | Đánh giá quyền sử dụng, thu thập thí điểm, xử lý xung đột | Mỗi dữ liệu nhập có nguồn, thời điểm, patch, chế độ và tình trạng xác minh; kiểm soát nguồn trùng |
| M4 — Mở rộng nội dung | Tăng độ phủ chỉ số, công thức, luật, bản đồ, kinh tế và cơ chế | Đo độ phủ theo từng nhóm; đánh dấu thiếu và chưa kiểm chứng; không đặt ngưỡng tùy tiện |
| M5 — Phiên bản và chất lượng | Quy trình cập nhật patch, kiểm thử tự động, đóng gói và lịch sử thay đổi | Kiểm thử chạy thực tế, báo cáo tái lập, dữ liệu đóng gói có mã kiểm tra |
| M6 — Tích hợp | Kiểm tra sử dụng thử với Strategist, Laboratory và Yi Lab | Tương thích dữ liệu, không làm hỏng baseline hay khả năng offline; phê duyệt trước khi đổi phiên bản ghim |
| M7 — Phát hành | Phiên bản đầu tiên đủ phạm vi được duyệt | Tất cả điều kiện bắt buộc đạt, giới hạn công bố rõ, owner phê duyệt |

Các mốc là đề xuất kế hoạch, không phải lịch cam kết. Có thể nghiên cứu nguồn song song với M1; mọi nhập liệu phải qua kiểm tra quyền sử dụng. Phần mở rộng được ưu tiên theo nhu cầu và bằng chứng, không tuyên bố bao phủ hoàn toàn trò chơi nếu chưa đo được.

## Ranh giới
Dữ liệu sự thật và quan sát thuộc Core; diễn giải chiến thuật thuộc Strategist; mô phỏng thuộc Laboratory; giả thuyết nghiên cứu Master Yi thuộc Yi Lab. Kết quả thực nghiệm từ các dự án có thể trở về Core sau đánh giá bằng chứng độc lập.

### First execution checkpoint

C0 strategy identity/demand slice + C1 name aliases + C2 first conditional mechanics rules delivered as candidate. [Receipt](../knowledge/consumer_demand.json); native CI pending. C0 full cross-consumer mapping remains partial; next Lab/Yi exact field dependencies and broader mechanism-family reference research. No client dependency for internal work.

C0 scoped projection accepted at 478afa7cf9a793907b43135a87f49d55c30350d7 (131 tests, verified reference ZIP, exact rollback). C1 unresolved composite/variant candidates recorded without equivalence. C2 shared consumer demand priority now drives source research; four shared missing rule identities received official unversioned references plus related and historical Twitch rules. Next verify candidate and advance remaining shared gaps; expand C3/C4 using Lab formula/asset queue. No native client prerequisite for internal work.

C0 scoped and first C1/C2 reference batches passed Core CI 48218384347 (133 tests); verified 479-record bundle. Next remaining shared rule gaps and C3/C4 factual dependencies; see current receipt. No canonical transfer.

C2/C3 reference batch Core QA PASS at 82ab5e8 (134 tests); 493 records. C4 first parameter batch adds 12 typed historical 7.3 terms across five local-only Laboratory ability demands; 505 records, full formula queue unchanged. Native candidate CI pending. No activation or release.

C4 first numeric reference batch: tested a080a7d, Core QA 48223600779 PASS (135 tests); 505 records, 86 nominal slots with reference, 24 rule identities. CI-built 23-file bundle passed integrity checks, outer digest observed from GitHub metadata, not independently downloaded. Rollback tree reconstructed exactly to 35b0374 without moving a ref. Consumer CI at readback: Suite strategy QA in_progress; Suite Yi Lab QA success; Suite laboratory QA in_progress. No gameplay or release admission. Remaining work: 12 shared rule gaps, 53 item/20 rune rule gaps, 66 complete formula-reference identities, and unresolved identity/patch scopes. Evidence-only checkpoint.

## Accelerated Core delivery (owner direction 2026-12-09)
- Run five independent research queues (champions, equipment/runes/spells, combat, systems, quantitative) against the existing C1–C4 and RC registry; consolidate one coherent candidate per integrated batch. Do not add a competing roadmap or database.
- Use pinned R2 read-in-place lookup for existing inherited information; no raw export or implicit promotion. Prefer precise source-backed facts and resolve shared dependencies, not record-count quotas.
- Before a commit, regenerate all three existing derived reports with `python -m tools.refresh_research --write` from Core, then run its normal QA. One integrated CI run per candidate, retaining mandatory checks and regression gates; do not disable consumer workflows. Evidence receipts can be folded into the next substantive change where safe.
- Parallelize independent source review and read-only projections; serialize branch writes with expected-head checks. Report by accepted milestone, preserve failures and blockers, no recurring small permission requests.

Accelerated development activated by owner. Previous HEAD 64e68a4: four native CI workflows success. Integrated batch 505→585 research records (80 new, 24 existing exact-scope rows skipped), item/rune rule gaps 53→41 / 20→19. Added typed historical publisher data and conditional item/system rules; no automatic Ranked/current promotion. R2 in-place lookup spans 143 champions, 715 nominal ability slots, 175 item identities, 52 rune identities, four system sections; numeric single-field lookup with source blob and locator, text/compound values pointer only, no copied dataset. New refresh command reuses existing validators and derived report computations; native QA pending. Shared ability and full formula queues remain open. No protected input, scoring, runtime or release gate changes.

Accelerated candidate reconciliation: 6 duplicate same-source entries removed (existing Baron numeric facts and monster scaling rule), Baron rule aligned to existing identity. Net 74 new original reference records, ledger 505→579; 24 exact-scope records skipped initially. Pinned in-place reader also exposes individual item stats and separate ability component base/coefficient values with original component patch/status, without aggregation, raw text or canonical promotion. Prior candidate Core CI 48228089996 success; final revised candidate CI pending.

Accelerated targeted continuation candidate: ledger 579→635, 56 new source-backed records and 8 existing scope keys skipped. All 12 shared gaps reviewed; Corki E and Malphite E gained historical effect.rule references, ten still without any rule reference and all exact current semantics open. Item/rune reference queues 41→36, 19→19. All 66 Lab local-only formula demands receive exact-scope reference-pointer projection; 10→19 have some reference, 10 gain new numeric terms, none claimed as full formula. Community links are discovery only, no raw ingestion. Native CI pending; no runtime, protected data or release change.

Accelerated mechanism-family candidate: 635→740 records, 105 selected official patch facts, 0 exact scopes skipped. Historical rules for Jax E, Morgana E and Tryndamere R reduce missing-any-rule queue 10→7, not exact target semantics. Item/rune gaps 36→25 / 19→19; formula identities with some scoped reference 19→30/66; complete formula queue unchanged. Read-in-place Strategy source pointers and a specific Tryndamere rank attack-speed discrepancy candidate retained; no consumer edits. Native QA pending.

Component demand correction (owner approved): legacy 66-slot damage.formula queue remains historical diagnostic only, not a completeness denominator. Actual local R4–R9 declarations cover 66 slots / 78 components (74 damage, 3 shield, 1 heal), 169 model parameter needs, 43 with discovery pointers and 3 requiring field-mapping review. 209 separately scoped gameplay research questions; no model parameter, effect or slot admitted. Read-only source locator projection, no copied model values or engine. New QA checks source blob and complete slot coverage; native CI pending. Prior HEAD 33ec1b2 all four CI workflows passed at entry. Prioritize component/condition-specific research, not adding generic damage.formula to shield-only slots.

Component demand refinement: six typed ability vocabulary additions (target current/max health ratios, healing base/AP/AD, generic shield AP) resolve all three declared parameter field-mapping holes; no values added to the 740-record research ledger. 169 parameter needs classified by candidate scope: {"other_scope_only":43,"no_reference":126}; 0 unmapped. Removed broad damage.formula/range and shield range as direct base-parameter discovery fields. Component projection is auto-refreshed by existing refresh_research command; original source pin and historical 66 diagnostic preserved. No candidate is a model match or canonical value; all 169 parameter needs and 209 mechanism questions remain open for component/scope review. CI for initial component candidate ac32147 PASS; refinement pending.

Component-demand future-ready refinement: keep the 740-record historical prefix fixed by ordered claim IDs, retain old batch assertions on their historical inputs, and regenerate current model/roster/demand projections with the existing refresh command. Tests now admit new valid reference fields and exact-scope candidates without ever treating them as admitted model facts; synthetic future-reference test verifies healing and damage isolation. No research values added, no validator/gate lowered; CI pending.

Component-led publisher research candidate: 740→845 records, +105; parameter no-reference 126→82, other-scope 87, zero admitted. Rule-reference queues shared 7→6, items 25→25, runes 19→10. Selected historical typed facts and bounded rules; no inferred patch carry-forward. Source locator validator accepts only two verified exact patch-specific aliases. Historical prefix unchanged. Native CI pending.

Accelerated breadth candidate: 845→1054 records (+209) from 31 publisher pages; parameter no-reference 82→67; item/rune missing-any-rule queues 25→12, 10→3; shared 6→6. Historical champion endurance cohort, selected formula inputs, spell effects, equipment/rune mechanics and economy rules; preserve exact scope and no admission. Brand P publisher/Lab discrepancy and existing Kog'Maw Q/R source identity concern flagged for review, not silently corrected. Native CI pending.


Accelerated breadth + follow-up: 845→1183 reference records (338 additions), first breadth CI PASS 48235337513 at 74c99c3d8130b2db39e95161dc7145626462cae4; follow-up candidate adds 129 across 19 publisher pages. Missing parameter references 82→64; item effect-rule gaps 25→3; rune gaps 10→0 (partial/magnitude-only references included). Historical scope retained, zero canonical admissions. No pin, runtime, scoring or release changes. Follow-up QA pending.


Breadth follow-up acceptance: Core 156/156 PASS at f44bc63eb9d0afe6f481d6388b76df36806fb74a, run 48236044470; CI artifact 16252334011, internal bundle and upload digests recorded. Rollback reconstruction exactly matches initial tree fd145d3d9a41398344e3891073d55a59673158b0. CI snapshot: Suite strategy QA in_progress; Suite laboratory QA in_progress; Suite Yi Lab QA success; Suite core QA success. Independent artifact download not performed. No source admission, protected pins, runtime or release changes. Remaining scope and source identity gaps explicitly open.

Component-focus candidate: 1183→1201 records (+18); missing parameter references 64→59, other-scope 110, zero admitted. Selected publisher historical damage, shield, cooldown and conditional effect references; total/bonus AD kept separate, disputed Orianna W duplicated formula withheld, Kog'Maw Q/R attribution remains unverified. Prior candidate Strategy PASS, Laboratory cancelled (not PASS), Core/Yi PASS. Native QA pending; no scoring, runtime, pin or release changes.

Wide3 execution: 1201→1371 references (+170 from 45 verified publisher pages); 27 exact scope duplicates skipped and one item identity withheld. 251/715 nominal ability slots with references, 133 with effect.rule; Strategist rule queue 82→59; model parameter no-reference 59→56, other-scope 113; all 169 unadmitted. Item rule queue 3→2 includes Sheen purchase exclusivity only, not passive completeness. Six shared defense/cleanse semantics still open. Native Core 157/157 PASS, run 48239544976, tested 16fab088f3d133033a93669a2221815c6c5b91cb; Yi Lab PASS; other consumer CI snapshot: Suite Yi Lab QA success; Suite core QA success; Suite strategy QA in_progress; Suite laboratory QA in_progress. All four workflows passed at preceding checkpoint 9122fdd. Bundle CI integrity PASS, independent download not performed; rollback tree exactly reconstructed to 4a4a9e280a437af6f6e092d467f40701ddbcbd14 without moving ref. No scoring, runtime, protected pins, canonical or release change.

Wide4 execution: 1371→1576 references (+205, 20 publisher pages); 14 duplicate scopes skipped and four ambiguous identity/field proposals withheld. 278/715 ability slots have references; 159 have effect.rule, Strategy queue 59→50. Published 7.2 knockdown and item/rune true-damage modifier rules, 7.0 match systems, and historical 6.0 endurance adjustments; no inferred carry-forward, blink/immunity exceptions or component completeness. Parameter queue remains 56 no-reference, 113 other-scope, zero admitted; six shared defense/cleanse gaps remain. Native Core 157/157 PASS at 788c68e56bd95eeeddf2f3f7efaefd752b7ae300, run 48241915281; Yi Lab PASS; CI snapshot Suite strategy QA in_progress; Suite laboratory QA in_progress; Suite core QA success; Suite Yi Lab QA success. Wide3 Laboratory cancelled, other three workflows passed. Bundle integrity PASS in CI, no independent download. Rollback tree exactly reconstructed to 84088fd16c3e8ae544b6305b81a7d31213582008 without ref movement. No scoring, runtime, protected pins, canonical or release change.
