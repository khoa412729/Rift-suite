# RIFT LABORATORY — CONTEXT TRANSFER DOCUMENT

**Ngày bàn giao:** 29/11/2026 (UTC+7)  
**Checkpoint thực tế:** 10.4.7.1 Research Workspace Rebuild (quy ước sản phẩm: v1.0 Foundation)  
**Milestone kế tiếp:** v1.1 — Product & Architecture Overhaul  
**Data target:** Wild Rift Ranked 7.3g | **Core:** Rift Core R2 | **Combat scheduler:** R9 + các overlay 10.4.6/R2/R2.1/10.4.7  
**Release status:** Technical/UI QA PASS cho phạm vi baseline partial; không phải client-equivalence certification.

Tài liệu này thay thế Context Transfer Document ở checkpoint 10.4.6 về mặt định hướng vận hành. Các tài liệu và phiên bản lịch sử giữ nguyên để truy xuất provenance, không phải roadmap cần thực hiện lại. Mã nguồn thực tế và evidence trong release là nguồn sự thật về hành vi hiện có. Nếu phát hiện mâu thuẫn, đọc mã và tái lập fixture trước khi sửa; không suy diễn từ concept UI hoặc kết quả minh họa trong chat. Tài liệu bàn giao không phải bản phát hành v1.1.

## 1. Resume contract — bắt đầu chat tiếp theo

- Chat chỉ tập trung vào Rift Laboratory. Đọc tài liệu này, giải nén release checkpoint, kiểm tra SHA-256, đọc QA/audit và source mới nhất. Tiếp tục từ HTML thực tế 10.4.7.1, không xây lại từ đầu, không quay lại R2 hoặc các milestone đã triển khai.
- Thực hiện v1.1 Product & Architecture Overhaul theo product design ở mục 4–6. Ưu tiên luồng người dùng và shared research API; giữ nguyên engine đã QA cho đến khi replacement chứng minh parity. Không đồng nhất việc đổi version sản phẩm với đổi scheduler, Core hoặc schema.
- Khi người dùng nói “Thực hiện” hoặc “Tiếp tục”, mặc định triển khai cả milestone/cụm workstream có ý nghĩa lớn nhất khả thi; không chỉ thêm vài adapter rồi phát hành revision lẻ. Nếu chưa đạt acceptance, báo partial và blocker cụ thể; không tạo coverage giả hay placeholder được trình bày như tính năng hoạt động.
- Dùng công cụ/plugin phù hợp thực sự cho nghiên cứu, source, test và validation; không gọi hàng loạt plugin để hình thức. Ưu tiên bằng chứng Ranked 7.3g, không tự đổi patch. Không hỏi lại quyết định đã chốt. Không hứa làm nền/trả kết quả sau.
- Phát triển trên mã thực tế, có focused QA, inherited regression, parity, stress, UI/visual QA và manifest. Báo cáo rõ executed vs not executed, dữ liệu xác minh vs baseline/assumption/unresolved. Giữ tài liệu và artifact đủ để một chat mới tiếp tục không phụ thuộc lịch sử hội thoại.

## 2. Product definition và ranh giới

Rift Laboratory là công cụ nghiên cứu ngoài trận, theorycrafting và combat/build experimentation, dành cho người chơi muốn hiểu **vì sao một lựa chọn mạnh, trong điều kiện nào**, không phải pre-game recommendation app. Rift Strategist độc lập, phục vụ Draft, Build, Game Plan, trả lời nên làm gì nhanh chóng ở phòng cấm/chọn. Lab không phải điều kiện phát hành Strat. Không đưa combat simulation, optimizer nặng hoặc hệ thống nghiên cứu trở lại Strat. Có thể chuyển kết luận đã kiểm chứng thành quy tắc chiến thuật bằng quy trình khác, không tự tích hợp trong nhánh này.

Hai nhánh dùng chung Rift Core R2, nhưng version, session/state và phát hành độc lập. Giữ prefix `rift-laboratory-` tách `rift-strategist-`. Không chỉnh source Strategist. Các tên Strategist trong legacy QA chỉ là alias fixture của Lab, không phải bản phát hành Strat. Legacy draft/purchase/economy tools giữ vì tương thích, không trở thành module chính.

Mục tiêu cuối: dễ sử dụng như build calculator nhưng có chiều sâu của combat research engine. Không lấy số module, số assertion hay số profile làm đại diện trực tiếp cho chất lượng sản phẩm. Không yêu cầu hoàn tất 143 full champion rotations như prerequisite của mọi milestone; mở rộng high-impact theo nhu cầu và giữ backlog trung thực.

## 3. Versioning và roadmap còn hiệu lực

Quyết định mới: Lab dùng version riêng, dạng MAJOR.MINOR.PATCH; hiển thị v1.1 tương đương v1.1.0 nếu cần metadata đầy đủ. v1.x là milestone có ý nghĩa; v1.1.x là fix/hardening trong cùng milestone; v2.0 dành cho thay đổi căn bản/breaking. Không dùng R1/R2/R2.1 làm hậu tố version sản phẩm mới. Revision engine lịch sử, Core version, target patch và export schema vẫn là metadata độc lập.

| Version sản phẩm | Mapping lịch sử | Phạm vi | Trạng thái |
|---|---|---|---|
| v1.0 Foundation | 10.4.7.1 | Independent Research Workspace, engine baseline hiện hữu | Checkpoint đã QA; chỉ quy ước tên, không repack |
| v1.1 Product & Architecture Overhaul | kế hoạch 10.4.8 | Build Lab, Combat Lab, Knowledge, shared session, stat/research API, UX và parity | NEXT, chưa triển khai |
| v1.2 Mechanism Expansion | kế hoạch 10.4.9 | Audit toàn catalog, declarative registry, bulk mechanism coverage | Pending |
| v1.3 Advanced Research | kế hoạch 10.4.10 | Power Curve, valuation/economy, sensitivity, batch, build path | Pending |
| v1.4 Integrated Build Optimizer | kế hoạch 10.5.0 | Objective-driven constrained optimization, trade-offs | Pending |
| v1.5 Maturity & Reliability | kế hoạch 10.5.1 | Calibration, performance, accessibility, native device QA, integration | Pending |

Không khôi phục roadmap cũ gộp bulk coverage vào 10.4.8 hoặc biến 10.4.9 thành chỉ valuation. Thứ tự ưu tiên chốt: **Product usability → Unified architecture → Mechanism coverage → Research tools → Build optimization.** QA là gate của mọi milestone, không đợi v1.5 mới test. Chỉ phát hành micro-patch khi có lý do kỹ thuật rõ ràng.

## 4. v1.1 — Product design chính thức (mục tiêu, chưa có runtime)

Vấn đề gốc của UI: tổ chức theo cấu trúc engine thay vì câu hỏi người dùng. 10.4.7 UI refresh còn dựng legacy renderer rồi chỉnh DOM. 10.4.7.1 đã tách frontend thật, nhưng vẫn dùng 7 tab ngang hàng, nhiều checkbox/model assumptions, build và kết quả xa nhau. Người dùng phản hồi UI “tùm lum”, đặc biệt các trường Yi/Vayne xuất hiện không đúng ngữ cảnh trong bản refresh. Không tiếp tục vá bố cục từng màn hình; tái tổ chức mental model theo product.

### 4.1 Information architecture

Chỉ ba module chính: **Build Lab (default)**, **Combat Lab**, **Knowledge**. Settings/Diagnostics/Legacy là khu vực phụ. Không có Results, Timeline hoặc Mechanics là tab cấp cao; đặt đúng ngữ cảnh. Không tạo nút Power Curve, Optimizer, Batch hoặc module chưa có runtime. Không phục hồi draft/game plan. Mỗi module sử dụng cùng một research session: champion, level, builds A/B, runes và scenario. Không bắt người dùng nhập lại khi chuyển tab.

### 4.2 Build Lab

- Visual champion picker (portrait, tìm kiếm, role filter nếu có dữ liệu đáng tin); item picker (icon, giá, stats, passive, phân loại); rune picker theo nhóm hợp lệ. Không chỉ dựa vào dropdown danh sách dài; nguồn icon, patch và offline availability phải được kiểm tra, có fallback trung thực.
- Sáu item slots, thao tác add/replace/remove/copy/swap, cost, budget, item exclusivity, boot restriction, invalid-state feedback. Không tự điền completed items không có trong inventory.
- Build A/B với **inventory và rune độc lập**; đây là yêu cầu mới, engine/UI 10.4.7.1 đang dùng chung rune subset và scenario cho A/B. Kiểm tra hỗ trợ per-build config bằng API, không giả lập rune độc lập chỉ ở UI. Quy tắc rune page thực tế cần xác minh trước khi claim full legality; cap 1 keystone + 4 minor hiện chỉ là proc subset. Primary path và secondary rune là mục tiêu picker, không phải capability đã tồn tại.
- Live stat calculation ngay khi đổi đồ/rune; base/growth, item, rune, conditional contributions, breakdown và provenance. Không buộc chạy combat để xem AD/AP/HP. Phân biệt unconditional và conditional, không cộng hiệu ứng chưa kích hoạt. Dùng một stat resolver nhất quán, expose unknown nếu dữ liệu thiếu.
- Chi phí A/B hiển thị trực tiếp; budget ceiling không phải đảm bảo equal gold. Chuyển sang Combat Lab bằng một thao tác, giữ trạng thái. Không gọi build tối ưu toàn diện từ static stats.

### 4.3 Combat Lab

Preset theo câu hỏi nghiên cứu; thời gian/target là gợi ý mô hình có thể sửa, không phải hành vi client. Preset phải chọn mode và action schedule phù hợp capability của champion. Nếu thiếu action đáng tin, báo unavailable hoặc yêu cầu custom timeline; không tự tạo rotation/AA đặc thù giả. Generic template phải opt-in rõ.

| Preset | Mục tiêu | Default concept (minh họa, có thể hiệu chỉnh khi triển khai) |
|---|---|---|
| Burst Test | Dồn sát thương nhanh | 3s, Squishy, abilities |
| DPS Test | Sustained damage | 15s, Bruiser, mixed nếu hỗ trợ |
| Anti-tank | Sát thương trên mục tiêu nhiều kháng | 20s, Tank, mixed nếu hỗ trợ |
| Survivability | Sống sót và sustain | 15s, Bruiser, incoming enabled |
| Combo Test | Chuỗi kỹ năng tùy chỉnh | 5s, Squishy, abilities |
| Custom | Toàn quyền kiểm soát | 10s, custom scenario |

- Sử dụng build/rune từ Build Lab; chọn target preset (Squishy/Bruiser/Tank/Custom), duration, mode. Không yêu cầu thiết lập từ số không.
- Combo editor bằng icon Q/W/E/R/AA và action variants thực tế; hỗ trợ timing, rank, stage, resource/cooldown, trạng thái ban đầu. Không biến một nút AA thành fake scheduled attack nếu API chưa hỗ trợ manual AA; chỉ expose semantics thực tế, ghi limitation. Structured row editor hiện là fallback có thể tái sử dụng; drag-drop chưa phải capability.
- Advanced: target HP/armor/MR/starting HP, uptime, proximity, ranged/adaptive flags, action schedule, resources, incoming event schedule, debuffs, sensitivity. Chỉ contextual fields đúng champion; Nasus/Senna/Veigar stacks, Corki ammo/cost theo thực tế. Jhin/Graves ammo chưa cấu hình được. Yi/Vayne legacy adapter chỉ ở Diagnostics/Legacy; main workspace dùng skill config chung, abilities-only safe default, mixed template explicit opt-in nếu cần.
- Tự sử dụng mechanism families có hỗ trợ trong preset thông thường là định hướng UX; không silently bỏ gate hoặc coi partial là verified. Cần policy rõ ràng về mặc định baseline và opt-in/consent, ghi config export, giữ switches đối chứng ở Advanced/Diagnostics. Việc bật/tắt overlay phải reproducible.

### 4.4 Results trong Combat Lab

Answer-first: **kết luận có điều kiện → metric chính A/B → biểu đồ → breakdown → event ledger → model limitations/diagnostics**. Kết luận phụ thuộc mục tiêu preset, metric khả dụng, cost và assumptions. Không gọi B tốt hơn mọi mặt chỉ vì DPS cao. Nếu A chết sớm, target chết hoặc kết quả unavailable, thể hiện rõ. Missing/null không biến thành 0. Không tạo confidence interval, kill probability hoặc stochastic output từ deterministic model.

Offense (damage/effective HP loss/DPS/burst/TTK), defense (EHP/damage taken/TTD), sustain (healing/overheal/shield), ability casts/cooldown, item/rune contributions, mana/energy, HP/damage timelines từ ledger thật. Chỉ hiển thị metric được engine hỗ trợ; ghi phân biệt actual/potential/pending. Chart không phải engine thứ hai, không extrapolate sau termination. Stale result protection: thay input phải invalidate export hoặc yêu cầu run lại. Export config/result và provenance, phân biệt product/engine/schema metadata, giữ khả năng đọc kết quả cũ.

### 4.5 Knowledge và Settings

Knowledge: encyclopedia của champion, item, rune; base stats/growth, skill/formula, effects, interaction, source/patch, audit và capability. Tìm kiếm/lọc theo type/status; 143 champion, 175 item records, 52 rune records. Phân biệt source-backed reference/verified data với baseline model, assumption, partial implementation, unsupported, unresolved/conflict. Không gọi tooltip đã đối chiếu là client-calibrated.

Settings: general, model/simulation assumptions, sensitivity, version/metadata, export, runtime trace và QA, legacy workspace/economy/purchase. Ẩn revision R3–R9, debug flags và full event ledger khỏi luồng mặc định. Giữ research config session-only, không tự đổi policy sang persistence/import/cloud. Reload mất config; JSON export là phương thức lưu hiện tại.

### 4.6 Inspiration đã nghiên cứu

| Nguồn | Điều áp dụng | Điều không sao chép |
|---|---|---|
| https://lobb.dev/ (League of Building) | Champion-centric workspace, stat sidebar, skill combo, breakdown | Không nhập dữ liệu LoL PC |
| https://wrstat.com/ và /vs (WRStat) | Champion-first, visual item/rune picker, compare flow | Trang được xem ghi 7.3d; không thay dữ liệu 7.3g |
| https://lolsim.io/ và /sim (LoL Sim) | Answer-first A/B, TTK | Không giả stochastic simulation/CI |
| https://www.raidbots.com/ (Raidbots) | Guided Quick Sim/Gear Compare/Advanced | Không copy engine WoW |
| https://pathofbuilding.community/ | Formula/stat trace, conditional modifiers, EHP | Không copy UI dày checkbox |
| https://frzyc.github.io/genshin-optimizer/ và https://keqingmains.com/misc/multi-optimization/ | Objective-driven optimization, constraints | Optimizer thật để v1.4 |

Nguồn tham khảo product design, không phải nguồn số liệu game Lab. Lượt nghiên cứu trước dựa vào trang công khai, tài liệu và screenshots, chưa kiểm thử đầy đủ các tính năng đăng nhập. Không cần clone giao diện hay nghiên cứu lại toàn bộ nếu không có lý do.

## 5. Kiến trúc mục tiêu v1.1 và hướng mở rộng

`Product UI → Shared Research Session → Application API (calculate / simulate / compare) → unified stat/state/event/validation contracts → existing Combat Engine → Rift Core R2`.

- Tách presentation khỏi engine, giữ frontend độc lập và nguồn JS/CSS chỉnh sửa được. Không quay lại `renderLabR3()` cho workspace chính hoặc sửa DOM legacy thành UI mới. Vẫn có đường Legacy riêng, regression không mất chức năng.
- Chuẩn hóa stat pipeline: actual inventory, base/growth, flat/percent/conversion, conditional mods, attack speed caps/conversion, pen/shred/amp ordering, no double counting, provenance. Kiểm tra consistency giữa `labInventoryR3`, purchase/snapshot/valuation và combat. Không phải tất cả đường legacy đã dùng chung một resolver.
- Chuẩn hóa event contract/taxonomy: cast, stage, impact, real auto, extra/phantom/on-hit, item/rune proc, incoming, heal, shield, deferred, resource, CC và termination. Ledger và state có một contract rõ, giữ behavior cũ qua adapter đến khi replacement pass parity. Không chồng overlay vô hạn, nhưng cũng không rewrite toàn bộ runtime chỉ để code đẹp.
- v1.2 mở rộng declarative mechanism registry dùng chung Trigger, Scaling, Stack, Cooldown, Modifier, Periodic, Resource, Sustain, Threshold, Utility và Interaction. Hỗ trợ custom adapter cho cơ chế đặc biệt; data-driven fixtures. v1.1 chuẩn hóa điểm tích hợp, không claim đã migrate hàng trăm mechanics.
- v1.3: Power Curve theo level/gold/item completion, marginal value, gold efficiency/break-even, target matrix, sensitivity, batch, interaction và build path. Tái sử dụng purchase/economy, xử lý local beam non-monotonicity; không giả exact in-game timing.
- v1.4: constrained candidate search, objective burst/DPS/anti-tank/survival/balanced/custom; budget, slots, exclusivity, locked items và scenario; Pareto/trade-off giải thích, không claim global optimum khi heuristic. Valuation/utility phải có metric hợp lệ.
- v1.5: client calibration nếu có dữ liệu đo, performance mobile, native browsers, WCAG, production beam, cross-engine QA. Không tuyên bố full client simulation khi chưa đo.

## 6. Acceptance criteria v1.1 (operational gate)

Các gate dưới đây cụ thể hóa scope đã chốt, không phải test result mới. Phải báo từng gate PASS/FAIL/PARTIAL/NOT RUN cùng evidence.

| Workstream | Gate |
|---|---|
| Product UX | Chỉ Build Lab/Combat Lab/Knowledge ở navigation chính; default Build Lab; Settings riêng; chọn tướng/đồ, chạy guided test, xem kết quả trong luồng rõ ràng |
| Shared session | Một champion/level xuyên suốt; build/rune A/B độc lập, copy/swap đúng; scenario dùng chung, không mất state khi chuyển module; stale report gate |
| Live stats | Cập nhật trực tiếp không cần simulation; audit contribution, conditional vs unconditional, xử lý missing; đối chứng các snapshot hợp lệ với engine |
| Pickers | Visual assets có nguồn/fallback, search, hợp lệ inventory và rune; không claim full legal page nếu chưa xác minh |
| Combat presets | Mỗi preset có config executable, capability check, explicit assumptions; không phát sinh cast/template giả; custom editor giữ depth |
| Results | Answer-first theo metric thật, A/B delta, actual curves/ledger, unknown/potential đúng nghĩa, export current only |
| Contextual settings | Roster 143/143 UI, không trường Yi/Vayne global; legacy renderer bị vô hiệu hóa vẫn dựng được workspace mới |
| Architecture | Application API không phụ thuộc DOM; stat/event contracts được document/test; legacy adapters có đường đối chứng; Core deep equality |
| QA | Focused workflow, invalid input, no uncaught errors, 8 viewport × routes, offline Chromium, inherited 18 scripts + new suite, independent-page parity, deterministic stress, conservation, export compatibility |
| Packaging | Standalone HTML, reproducible source/test scripts, QA MD/JSON, audit, screenshots, manifest SHA-256/CRC; report rõ blockers và not-run tests |

UX cần được kiểm thử theo task thực tế, không chỉ document overflow. Mục tiêu là người dùng hiểu được luồng cơ bản không cần đọc hướng dẫn dài. Không ấn định một ngưỡng thời gian thao tác hoặc độ chính xác client chưa được đo. Những mục khó chưa đạt phải ghi rõ, không lấp bằng prototype.

## 7. Checkpoint thực tế và cách sử dụng source

File chính: `Rift_Laboratory_v10_4_7_1.html` (971843 bytes), SHA-256 `e6320c801b1569c5859d2475f79e7b34dbedf0c14a1cd3c2a308421f908fb987`. Giữ nguyên tên artifact lịch sử; không có HTML v1.1 ở lần bàn giao. Release ZIP `Rift_Laboratory_v10_4_7_1_release.zip` gồm 116 entries (115 manifest-listed files + manifest). Source base engine 10.4.7 hash `b40267d50c52615278458c2f3663f302fba04a486d4f528a117c1aefb4a305d8`.

| Path trong checkpoint ZIP | Vai trò |
|---|---|
| HTML và `..._QA.md`, `..._QA.json` tại root | Runtime và evidence mới nhất |
| `dev/workspace.js`, `dev/workspace.css`, `dev/build.py` | Independent frontend, build pinned base |
| `source/Rift_Laboratory_v10_4_7.html` | Engine base + legacy renderer, không phải UI refresh |
| `source/Rift_Laboratory_v10_4_7_Item_Rune_Audit.json` | Audit 175 item / 52 rune chính thức hiện hành |
| `source/Rift_Laboratory_v10_4_6_R21.html` | Predecessor cho Defense-off parity |
| `core/Rift_Data_Pack_7_3g_v10_4_5_R2.json` | Immutable canonical pack, schema 1 |
| `core/Rift_Champion_Knowledge_v10_4_5_R2.json` | Knowledge export, không phải data pack nhập thay thế |
| `dev/qa_workspace.py`, `dev/parity_fixture.py`, `dev/qa_off_parity.py` | Workspace and isolated parity |
| `dev/qa_1047.py`, `qa_dynamic_defense.py`, `qa_r2_on_r21.py`, `qa_r21.py` | Focused engine suites |
| `dev/run_regression.py`, `dev/regression/qa*.py` | 13 historical suites |
| `qa/`, `qa/regression/` | Logs, status, fixtures, screenshots, exports, catalogs |
| `MANIFEST.json` | File size/hash map, excludes itself |

Thực trạng: monolithic standalone HTML với inline JS, offline, no backend. Builder Python chèn JS/CSS bằng exact anchor, verify predecessor hash. Chưa có npm app/module bundler. `workspace.js` dùng `rwDraft`, `rwView`, `rwReport`, `rwSignature`, `rwConfig`, `rwRun`, `rwRender`; `labRunR3(cfg,items)` gọi trực tiếp, trả report theo build. `rwRun` tạo A/B từ cùng cfg, hiện có chung `runes`; schema `version:LAB_VERSION_R3`, `patch`, `config`, `A`, `B`. UI version `RW_VERSION=10.4.7.1`; engine report vẫn giữ version hiện có. Cần giữ lịch sử export khi đưa v1.1 product metadata.

Hiện có 7 routes Scenario, Build A/B, Timeline, Mechanics, Results, Knowledge, Diagnostics. `rwCurrent` so JSON.stringify draft với signature; `rwStatus` export chỉ current và các result partial hợp lệ. New workspace giữ in-memory draft khi sang legacy, không tự migrate draft hai hướng. `rwChampion` reset fields đặc thù, giữ scenario/build chung; ranged/adaptive vẫn là lựa chọn scenario. `rwProfiles()` lấy R9 hoặc static catalog. UI validates rune cap 1+4; direct legacy API vẫn có thể nhận 5 minors. Source byte-identical đến initialization anchor so với 10.4.7; new UI tái sử dụng một số pure result/knowledge helpers và HP plot. Không có optimizer/Power Curve/batch mới.

## 8. Hợp đồng kỹ thuật và data governance

| Layer/API | Trách nhiệm |
|---|---|
| `FOUNDATION`, `KDB`, `NAMES`, `ITEM_POOL`, `RESTRICT_GROUPS` | Canonical bundled core, runtime pack, roster và shop/recommendation constraints |
| `validateFoundation`, `validateCombat10`, `attackSpeed10`, `championStatsAt`, `rank10`, `evaluateEffect10` | Validation, AS, stat/rank/formula lookup; unknown/partial/conflict có thể trả null |
| `championKnowledge1045`, `championCoverage1045`, `abilityComponent1045` | Core R1/R2 knowledge, không đếm local overlay thành Core |
| `purchaseStats104`, `snapshot6`, `metrics6`, `score6`, `optimize6` | Legacy snapshot/valuation; purchase snapshot dùng actual inventory, legacy build snapshot có thể giả định completed items. Chưa thống nhất hoàn toàn |
| `shopPlan1042`, `shopTransitions1042`, `econSim1043`, `econPlan1043` | Purchase/recall/charge upgrades và expected-income model |
| `MECH1044`, `mechanism1044(snap,target,runes=[],opts={},db=KDB)` | Shared 50ms damage event engine, items/runes, state, ledger; legacy template/partial adapters |
| `prepareRotation1045B`, `prepareSequenceR3` | R2 structured cast-only, R3 static multi-hit/recast |
| `prepareR4`, `r4Tick`, `r4Cast`, `r4Hit`, `r4Auto`, `r4CD`, `r4Gain`, `r4Refill`, `r4Finish` | Dynamic scheduler, resource/cooldown/charge ledger. `sequenceR4.revision` giữ behavior của revision cũ |
| `R5_PROFILES` … `R9_PROFILES`, `r5*` … `r9*` | Champion-specific overlays, stage/mark/stack/AS/AD/attack eligibility; catalog là nguồn danh sách chính xác |
| `ITEM1046`, `RUNE1046`, `NOTES1046`, `itemAudit1046` | Registry 10.4.6; new runtime `extPrimary`, `extAuto`, `extAbility`, `extTick` bên trong mechanism1044 |
| `labInventoryR3`, `labRunR3`, `defaultLabR3`, `parseLabActionsR3`, `renderLabR3` | Standalone workspace, config parser, A/B và result/knowledge UI |

API fixture ví dụ (trong browser context, không phải API mạng):

```js
const target = {hp: 1000000, armor: 0, mr: 0};
const snap = labInventoryR3('Lux', ["Luden's Echo"], 7, target, 10000);
const result = mechanism1044(snap, target, [], {
  level: 7, seconds: 10, uptime: 0, castInterval: 2,
  spellPhysical: 0, spellMagic: 100, spellTrue: 0,
  allowTemplate: true, itemOverlay: true
});
// result.rows, result.bySource, result.damage, result.effective, result.itemOverlay
```

Dynamic action API dùng `sequenceR4:{actions:[{t:0,name:'Q',rank:1}],revision:9,initialStacks:0,allowBaseline:true,manaPct:100,regen:true,ammo:4,corkiCost:20}`, với các generic spell input bằng 0, `castInterval:0`, không bật `championMode` đồng thời. Tên action phụ thuộc tướng và catalog. `revision:9` vẫn là champion runtime hiện hành trong engine lineage 10.4.6–10.4.7.1. Không tự nâng revision number để rồi chọn nhầm registry. `itemOverlay` độc lập với champion revision. `snap.n`, `snap.base`, `snap.s`, `snap.items`, target `{hp,armor,mr}`. Đọc source cho toàn bộ opts/return shapes và edge conditions.

### Invariants của engine

- Cast-start, cast stage, impact và real auto là sự kiện khác nhau. Một lần cast chỉ trả phí một lần; multi-hit/DoT không tự trở thành cast mới, một rune trigger mỗi stage theo quy ước bảo thủ. Recast có lifecycle riêng. Spellblade arm tại cast start (R3+), không trùng generic cast/R2 rotation/adapters.
- Dynamic timeline: regen/recharge → external events → cast → impact → real auto (queued legacy item effects có thứ tự kế thừa); same-time impact không retroactively hợp thức hóa cast trước nó. Failed attempt không tiêu tài nguyên, ammo hoặc cooldown, không auto retry. Parent recast fail thì stage con cancel. Skill rank/points/lockout/cooldown/time-grid/finite inputs kiểm tra nghiêm.
- Tài nguyên `end = start + effective regen + effective refund − spent`; cap/waste ghi riêng, cooldown clamp không âm, charge serial refill. Không dùng planned cost như actual spend khi mục tiêu chết sớm. HP và damage ledger bảo toàn, dừng future events khi target chết; Defense 10.4.7 cũng dừng khi player chết. Overkill tách khỏi effective HP loss.
- Real attacks, extra attacks, additional on-hit, spell packets và item/rune proc là các eligibility khác nhau. Không tạo recursion/phantom cascade. Lưu ý quy tắc extra-hit Kraken/Guinsoo khác theo adapter đã khai báo; không đồng nhất tùy tiện. Proc 10.4.6 không tự trigger lẫn nhau, ngoại trừ Collector xem xét mọi packet. Legacy reactive effects giữ behavior cũ khi overlay off.
- Rune/item phải được chọn hoặc có trong inventory; tránh bug unselected rune proc đã sửa. Các profile thiếu dữ liệu phải bị gate, không giả AS/scale. Kết quả status partial không bị nâng thành verified chỉ vì pass QA.

### Data governance và baseline

Core R2 là immutable artifact trong nhánh Lab; `FOUNDATION` export đã được test deep equality với JSON canonical qua các revision. R2 Core có 215 source entries, 144 keys stats/abilities (143 playable roster; một entry ngoài roster), 175 items, 52 runes, `combat`, `purchaseAudit1041`, `economy1043`, `mechanisms1044`, `champion1045`. Không thay Core hoặc save schema khi chỉ sửa Lab. Nếu một ngày cần Core migration, phải là quyết định rõ ràng, kiểm tra custom imports và hai nhánh; hiện không làm.

- Target đóng băng Ranked **7.3g**, không tự nhập ARAM/AAA hoặc LoL PC, không tự động cập nhật patch sau. Nguồn Riot patch notes ưu tiên cho thay đổi chính thức, đối chiếu patch history và tooltips (WRstats, WildRiftFire, Wild Rift Wiki, RiftPatchNotes, Wild Rift Pocket, Wild Rift Tools, Tencent CN mirror). Exa đã hữu ích khi web cache lỗi; Parallel đã được dùng trong giai đoạn nền trước, dùng khi phù hợp. Link từng công thức ở catalog/audit; không dùng số không có nguồn chỉ để đạt coverage.
- `reference`, `baseline`, `partial`, `conflict`, `unknown` có nghĩa khác nhau. Core schema mỗi champion 5 slot P/Q/W/E/R, một slot có component không có nghĩa skill đầy đủ. Alternative totals (ví dụ Aatrox sweetspot, Yi Q aggregate, Graves R cone/direct) không cộng với thành phần thay thế. Range/CC/duration không rõ giữ nullable; N/A chỉ khi có căn cứ. Historical source không đồng nghĩa 7.3g verified. Mốc thời gian, interpolation, crit expectation, cooldown expiry, hit eligibility và proximity là model assumptions, cần ghi rõ.
- Hai AS profiles Hwei/Sylas thiếu bốn tham số (base, ratio, starting bonus, growth); giữ auto gate, cast-only có thể chạy. Xayah growth 3.0% từ mục riêng Riot ưu tiên hơn appendix 3.4%; lưu conflict. Hwei Q/W cooldown conflict, Q repeat blocked; Lee Sin R mixed scaling partial; Sylas W max heal conflict. Corki cost 16/20 selectable, mặc định 20 từ Core. Darius R bonus AD ưu tiên Riot. Twitch E tách physical bonus AD / magic AP từ 7.3. Senna/Jhin crit modifiers, Zeri cap conversion và Graves pellets được ghi trong R9 evidence. Không silently overwrite custom data.


Bổ sung hiện hành: `advancedOverlay` và `defEnabled` độc lập với `itemOverlay` và revision R9; đều opt-in ở checkpoint. `shojinTrue` default false, sensitivity only; `firstInitiative` default false. Không tự đổi các flags để nâng coverage. Max combat 1–60s, action schedule ≤40, 50ms grid. Action raw syntax `giây action rank`; ví dụ Ahri `0 Q-both 3` / `2 E 1`. `5 takedown 0` là external event riêng cho Yi, không phải second simulated kill. Modes script/auto/mixed, dynamic mặc định. R9 special auto-only (Jhin/Graves/Senna/Zeri) cần baseline opt-in, uptime dương, lịch rỗng; generic auto không phải champion-specific DPS. Inventory actual ≤6, budget, duplicate, ≤1 boot, exclusivity; shop legacy có 5 ordinary + boot slot, không đồng nhất mọi luật shop với inventory editor.

Canonical Core hashes tại checkpoint: data pack `cea3e1b537d14535190218814b261b34857765a838e19bb55714fa0befbbdcf1`; knowledge `26c5387361463b107f852be4efa1015f8adfc0c5c66f42b1b7bdd33ad0a0f55d`. Core R2 không đổi; không âm thầm overwrite custom imports. Nếu cần Core migration, là quyết định riêng và cross-branch QA.

## 9. Coverage hiện tại — đúng grain, không phải full completeness

| Metric | Giá trị checkpoint |
|---|---:|
| Playable roster / base stats | 143/143 |
| AS profiles | 141/143 (Hwei, Sylas gated) |
| Core ability records | 715/715 classified slots |
| Core formula components / slots / champs | 101 / 62 / 20 |
| Core+Lab formula slots / champs | 128/715 / 40/143 (587 thiếu) |
| Structured action variants / champs | 125 / 35 (108 champs thiếu; 0 full rotations nghiệm thu) |
| Item partial profiles | 59/175 |
| Item charge-only | 1 (Statikk Shiv) |
| Item not-executed / unclassified | 86 / 29 |
| Rune partial profiles | 23/52 |
| Rune not-executed | 29 |
| Shojin named auxiliary/passive packet allowlist | 19 trên 14 adapters |
| Default scenario availability (opt-in baseline) | 129 partial / 14 unavailable |

143/143 UI render không phải 143 champion fully simulated. 14 unavailable trong default scenario: Akshan, Ashe, Gnar, Jayce, Kayn, Nidalee, Nilah, Samira, Smolder, Tryndamere, Urgot, Viego, Yasuo, Yone. 175 bao gồm finished/components/boots/upgrades, không phải 175 finished items. Một profile thực thi một phần không được gọi là full client verified. Một action variant có thể là alternative/recast/multi-hit, không phải một skill đầy đủ.

v1.2 mục tiêu định hướng 130–160/175 item và 45–52/52 rune mechanism profiles, subject to source/applicability audit; không phải acceptance quota bất chấp chất lượng. Audit lại toàn bộ 175/52/143, tách raw stats, passive, active, conditional, non-combat, stat-only, partial, unsupported và unclassified; mẫu số eligible phải rõ. Không tính stat-only thành implemented passive, không tự coi unclassified là stat-only. Không đạt đủ số thì báo phạm vi thực.

## 10. Nền tảng kế thừa (không làm lại nếu không có lý do)

| Milestone | Nội dung giữ lại |
|---|---|
| 10.3.0 | Roster, draft/build foundation, data/import validation và combat/partial scenarios |
| 10.4.0–10.4.1 | Recursive item trees, component/frontier và recipe integrity; 175 items, 150 recipes, 103 recommendation items (101 ordinary recipes + 2 quest transitions), tier-3 boots/support/tear upgrades |
| 10.4.2 | Deterministic bounded beam shop, parallel/core/boots policies, 5 ordinary slots + boot slot, exact component credit, family restrictions, explicit sell floor 70%, no auto liquidation, Tier 3 ≥600s/1000g; quest/tear input manual |
| 10.4.3 | Expected economy, 500 starting gold, passive/farm/camp/combat assumptions, behind/even/ahead, support quests/jungle income, manual events, up to 12 recalls/40 min. No exact live farm, XP, camp/wave simulation or recall optimization |
| 10.4.4 | Stateful combat, 29 item/component profiles + 10 rune profiles; 50ms, dynamic AS, crit expected, on-hit, penetration/shred, ramps, DoT, Spellblade; no incoming damage |
| 10.4.5 R1–R2 | AS from 99→141; source-aware 715 slot records, 101 core formulas, 20 champs, 15 cast profiles/8 champs, Yi/Vayne partial auto; rank/CD/mana checks |
| R3 | Independent workspace; 32 actions/10 champs; cast vs impact, multi-hit, delayed damage, DoT, Aatrox recast macro, mixed auto, actual mana |
| R4 | 40/14; dynamic cooldown/resource/charge; Ezreal hit/miss refund+on-hit, Lee Sin energy/Flurry, Yi refund/takedown, Corki ammo, Irelia mark reset |
| R5 | 72/22; Jarvan armor shred/current HP, Orianna hits, Morgana periodic/heal potential, Brand basics, Veigar AP stacks, Pantheon tap/throw, Jax empower, Gragas Q/W/E |
| R6 | 83/25; Brand Blaze, Pantheon Mortal Will, Jax AS/R, Darius bleed/Might, Diana Moonlight, Tristana bomb/AS/reset |
| R7 | 93/27; Kalista spears/Rend, Twitch hybrid E/poison, Vi armor/charge, unified Yi Q/P/E/R partial adapter |
| R8 | 108/31; Vayne Q/W/E/R, Kog'Maw on-hit/resistance shred/mana escalation, Lucian extra shot/E refund, Nasus Q stacks/R CD |
| R9 | 125/35; Jhin four shots/fixed AS/AD, Graves two shells/pellets, Senna Mist, Zeri AS cap/conversion; auto-only special profiles; full coverage audit |
| 10.4.6 | 11 new item, 5 new rune profiles, opt-in overlay and threshold inputs; baseline lịch sử |

Economy/purchase là mô hình deterministic, không tối ưu toàn cục. Đã phát hiện local beam có thể khiến nhiều vàng hơn không đảm bảo core hoàn thành sớm hơn (Master Yi từng có even Kraken 7:30 vs ahead 16:00); không coi đây là dự báo timing thật, giữ technical debt cho valuation/optimizer. Model không tự động bán đồ. Support quest completion 750, tear stacks 700, regen/camp/wave giả định phải giữ nguồn/setting; xem Core economy config khi cần thay. Không làm lại Purchase/Economy nếu không có regression hoặc yêu cầu mới.

### Legacy mechanism registry (partial)

Items: Berserker's Greaves, Black Cleaver, Blade of the Ruined King, Divine Sunderer, Dusk and Dawn, Guinsoo's Rageblade, Gunmetal Greaves, Heartsteel, Morellonomicon, Mortal Reminder, Nashor's Tooth, Oceanid's Trident, Rabadon's Deathcap, Riftmaker, Serpent's Fang, Unending Despair, Trinity Force, Kraken Slayer, Liandry's Torment, Essence Reaver, Wit's End, Infinity Edge, Iceborn Gauntlet, Lich Bane, Terminus, Recurve Bow, Haunting Guise, Sheen, Executioner's Calling. Runes: Conqueror, Electrocute, Lethal Tempo, Cheap Shot, Brutal, Coup de Grace, Cut Down, Legend: Alacrity, Absolute Focus, Scorch. Antiheal/antishield and heal/shield ở mức ghi potential/debuff, chưa có intake.

### 10.4.6 overlay — reference baseline trước Defense

| Item | Cơ chế đã chạy | Hạn chế/giả định còn hiệu lực |
|---|---|---|
| Eclipse | 2 primary events riêng trong 1.8s; 7% max HP melee/3.5% ranged physical; CD 6s; shield 150+.4 bonusAD / 70+.18 | Chỉ potential shield, không absorption; multi-hit cùng stage không đủ trigger |
| Luden's Echo | Isolated target 80+.09AP + 4×(22.5+.014AP), CD 9s | Không multi-target/empowered auto |
| Infinity Orb | +20% non-true ability damage nếu pre-hit HP <40%; thêm 15 flat magic pen nếu Core thiếu | Không empowered autos/true damage; không ghi đè custom positive pen |
| The Collector | Positive remaining HP <5% sau bất kỳ damage → execute riêng, +25 gold potential | Không prior threshold stacks/takedown economy; natural lethal không execute; lethal reset có thể bị phân loại item execute |
| Bloodletter's Curse | 7.5% MR shred/eligible direct magic ability packet, cap4, refresh6s; sau damage | Champion passive/item/rune packets excluded; positive MR, multiplicative shred |
| Blackfire Torch | 20+.02AP magic/s, burn refresh3s, +4% AP cho một target | Last tick có buff; không multi-target, AP multiplicative, timing approximate |
| Navori Quickblades | 15% remaining Q/W/E CD mỗi real auto, dynamic scheduler | Không charge recharge/extra hits/generic auto-only không dynamic |
| Phantom Dancer | +6% AS/real auto, cap5, refresh6s | Không MS/extra shot eligibility |
| Hextech Alternator | 25–60 magic trên ability hit, CD20s | Level interpolation, không empowered autos |
| Sunfire Aegis | 20+.015 bonusHP magic/s, bắt đầu 1s sau first damage, proximity | Combat/proximity liên tục, không monster/minion, no incoming |
| Overlord's Bloodmail | 2.5% bonus HP → AD, tăng AD 0–9% theo missing own HP đạt max ở 70% missing | Own HP cố định, simplified stat ordering |

| Rune | Cơ chế đã chạy | Hạn chế |
|---|---|---|
| Aery | 15–70 +.1 bonusAD +.05AP adaptive | Return time giả định 2s, damage only |
| Arcane Comet | 15–100 +2/previous hit +.1 bonusAD +.05AP; CD16–8s | Delay .5s, guaranteed hit, ability only |
| Dark Harvest | 35+11/previous soul+.1 bonusAD+.05AP; post-primary HP <50%, CD20s | Initial souls=0, chưa external takedown reset |
| Grasp | Sau 3s combat, next real auto: 3% maxHP magic, heal 1.3% potential, +8 maxHP; ranged ×.4 | Continuous combat assumption, không actual heal |
| Empowerment | 3 real autos; 40–165 adaptive, CD4s; 8% non-true amp | Expire 5s primary inactivity là giả định |

Mọi cơ chế 10.4.6 là partial. Nguồn chủ yếu là WRstats 7.3g/patch history được Exa lấy; web find Riot trực tiếp có cache miss, không tuyên bố full client verification. Official patch URLs: `https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/` (và hậu tố `7-3b`, `7-3f`, `7-3g`). URL từng item/rune nằm trong audit. First Strike, Shojin, Fleet Footwork được triển khai ở R2/R2.1 sau baseline này. Các cột hạn chế ở trên mô tả thời điểm 10.4.6; các actual HP/heal/shield upgrade của 10.4.7 được ghi ở mục tiếp theo.


## 11. Các milestone sau bàn giao cũ — đã thực thi

### 11.1 10.4.6 R2 — Advanced Item & Rune Interactions

Additive overlay opt-in, R9 unchanged. 40→48 item partial + 1 charge-only; 15→17 rune partial. Chi tiết reference values, source và scope xem QA report `Rift_Laboratory_v10_4_6_R2_QA.md` trong archive R2.

| Profile | Runtime và giới hạn |
|---|---|
| Sundered Sky | 160% guaranteed crit thay expected crit, target CD6s, 125% base AD +6% missing HP heal; IE/special crit chưa hỗ trợ |
| Titanic Hydra | 25 +3% bonus HP physical, CD1.75s, ranged ×.75, single-target |
| Stormsurge | 25% max HP / 2.5s, delayed 2s, 125+.1AP, CD25s, 25 gold potential nếu chết trước strike; direct effective damage, no AoE/MS |
| RFC / Stormrazor | Shared Energized charge, 80 / 100 magic; không mô phỏng range/MS |
| Statikk Shiv | +7 charge per real attack; charge-only, không giả primary lightning/secondary on-hit propagation |
| Kircheis Shard | Independent Jolt 40 magic, CD25s, 1s real-auto CD reduction; không gộp Energized |
| Spear of Shojin | 20 basic haste, +3% damage/stack, cap4, 6s, cast-root 1s lockout; R2.1 mở rộng passive/auxiliary |
| Malignance | 20 ultimate haste, 60+.05AP/s ×3s, −10MR; fixed proximity/one field, no geometry/overlap, Corki charge excluded |
| First Strike | 7% bonus true damage, [0,3) window, gold potential 10 +60%/45% bonus damage, CD20–13s; explicit initiative, incoming interruption unresolved |
| Fleet Footwork | 15–110 +.15 bonusAD+.1AP heal, 8% missing resource refund dynamic; independent charge, no single-attack AS/windup/MS |

Charge mặc định 0, 6/real auto historical assumption, movement/cast charge default 0; consume ready at attack start, không recharge từ cùng attack, extra/phantom excluded. Không recursion; Collector exception kế thừa. 10.4.7 sau đó chuyển một số heal/shield potential sang actual player HP. Nguồn official 7.3, 7.3b, 7.3d, 7.2 và WRstats 7.3g; source link từng record trong audit.

### 11.2 10.4.6 R2.1 — Interaction Refinement

Shojin Focused Will official Riot 7.0 và WRstats 7.3g xác nhận ability + champion passive amplification. Bổ sung 19 named auxiliary/passive packets ở 14 adapters: Jarvan IV Martial Cadence, Jax Grandmaster/Empower, Darius Hemorrhage/Crippling Strike, Brand Blaze burn/detonation, Vi Denting Blows/Excessive Force, Senna Absolution, Gragas Empowered attack, Tristana Explosive Charge, Nasus Siphoning Strike, Kog'Maw Bio-Arcane Barrage, Zeri Spark Surge, Twitch Deadly Venom, Vayne Tumble/Silver Bolts, Yi Wuju Style. True damage gated `shojinTrue=false`; opt-in sensitivity only. Direct positive effective packet mới gain stack, auxiliary không tự gain nếu thiếu cast root; ordinary auto/item/rune/unlisted excluded. Ledger ghi raw trước amp, stack count, category/type/time/raw bonus. Không tăng item/rune count, không tăng champion completeness.

### 11.3 10.4.7 — Defense, Sustain & Utility Engine

Two-way combat `defEnabled` opt-in default off. Incoming physical/magic/true, armor/MR + pen, reduction, actual HP, typed/universal shields, healing, overheal, lifesteal/omnivamp baseline, antiheal/antishield events, CC/tenacity, enemy AS slow, EHP/TTD, ledger. Player death stops future outgoing; target death ends window. Same-tick incoming ưu tiên. EHP static estimate current remaining HP/current resists, mixed 60/40, không gồm shield/heal/pending/pen; không đồng nhất TTD.

| Item | Implemented scope (partial) |
|---|---|
| Sterak's Gage | Lifeline 75% bonus HP, 5s linear decay, 70s CD, 50% base AD, tenacity |
| Immortal Shieldbow | Shield 380–700 melee / 320–550 ranged (7.3g), 3s, CD70s |
| Maw of Malmortius | Magic shield 220–530, 3s, conditional 10% omni; 70s baseline vs 75s conflict |
| Death's Dance | Deferred 30% melee/12% ranged physical/magic, three 1s true ticks; clear on kill, Defy heal pending |
| Randuin's Omen | 30% physical crit reduction |
| Force of Nature | 4 stacks magic damage, 7s, +70MR |
| Amaranth's Twinguard | 5 stacks 1/s, 30% bonus resists, 20% tenacity |
| Warmog's Armor | 30% heal/shield amp, 1250 bonus HP, 3.5% maxHP/s after 5s |
| Frozen Heart | 25% proximity enemy AS reduction |
| Warden's Mail | 15% AS reduction 1.5s |
| Bloodthirster | 15% lifesteal, overheal shield cap165–345 |
| Eclipse | Actual shield, inherited formula, duration 2s assumption |

12 item profiles (11 new, Eclipse upgrade). 6 new rune profiles: Bone Plating (current +3 eligible attack/ability, 30–60, 1.5s, CD40s); Second Wind (5HP/5s, 3+1.5% missing HP over5s, double melee); Nullifying Orb (35%, 60–180, 4s, CD60s); Revitalize (5% +10% below40%); Perseverance (10% tenacity, 10–15 armor/MR 1.5s); Legend: Bloodline (1–8% omni). 59 item partial +1 charge-only, 23 rune partial. Không tự thêm defensive champion casts.

Incoming schedule syntax: `time physical|magic|true amount [auto|crit|ability]`, `time heal amount`, `time shield|magicshield|physicalshield amount duration`, `time antiheal|antishield|reduce percent duration`, `time stun|airborne seconds`; ≤240 events, time 0–window, 50ms ceiling grid. Untagged damage không trigger Bone Plating. External events là scenario assertions, không phải enemy AI. A/B cùng incoming schedule, enemy raw attack/AS/pen.

Model conventions: Lifeline predicts/intercepts triggering hit (may trigger already low), typed shield first rồi earliest expiry; true bypass resist/scenario reduction nhưng consume universal shield; Bone Plating excludes true. Anti-shield event giảm existing và future shields khi active (không claim exact Serpent/Oceanid). Death's Dance deferred sau resist/shield, true ticks có thể consume universal shield, pool paid/cleared/pending; no postkill recovery. Lifesteal theo named AA/on-hit/Spellblade và attack-like allowlist incomplete (Riot 7.3 tách lifesteal khỏi omni); omni scenario/Legend/Maw, no AoE reduction. Legend stacks API only default0 UI; Second Wind refresh, Bloodthirster no decay in window; regen external không infer base. Warmog starts rested. Frozen/Warden chỉ generated enemy autos, không sửa explicit events. Target healing/shield chưa có, outgoing GW/anti-shield chỉ debuff state. Source evidence đầy đủ ở 10.4.7 QA/audit; Riot Ranked 7.3/7.3g ưu tiên hơn AAA ARAM.

### 11.4 10.4.7 UI refresh và 10.4.7.1 rebuild

UI refresh cải thiện search, cost/slot validation, copy/swap, stale export, action builder, HP chart, catalog audit, responsive, state retention; không đổi engine. Phát hiện kiến trúc parity harness sai: nạp 2 HTML liên tiếp bằng `set_content` trên cùng page có thể giữ global lexical bindings và so sánh runtime cũ với chính nó. Đã sửa bằng independent pages, assert no page errors, 160/160 Defense-off parity lại PASS. Không dùng harness cũ.

10.4.7.1 xây frontend riêng từ engine base 10.4.7, không layer trên refresh. Xóa Yi/Vayne legacy rank/adapter controls khỏi main, giữ đường Legacy, sửa navigation và header overflow. 7-route UI là checkpoint, không phải target v1.1. Tất cả mechanics/coverage trước giữ nguyên. Không native device tests, không game-client calibration.

## 12. QA evidence được bảo toàn

Các số dưới đây lấy từ báo cáo release và log đã lưu, không phải lần chạy mới khi bàn giao. Assertion/scenario counts có thể overlap; không cộng thành independent test cases.

| Checkpoint / suite | Recorded result |
|---|---|
| 10.4.6 | 421 focused assertions, 12 inherited suites PASS; 48 profile×mode cases |
| R2 | 4,916 assertions, 33 profile×mode cases, 480 stress (360 generic +120 dynamic), 13/13 inherited PASS |
| R2.1 | 7,507 assertions, 14 champion fixtures, 19/19 named packet observed, 280 stress, 160 overlay-off parity (historical), 13/13 inherited PASS |
| 10.4.7 | 4,184 +1,031 = 5,215 focused assertions, 420+120=540 stress; 56 player deaths/148 blocked casts in dynamic fixtures; 15/15 inherited scripts PASS |
| 10.4.7 UI | 62 checks, 240/240 full-object parity, 160/160 Defense-off corrected harness, 19 scripts incl new UI PASS |
| 10.4.7.1 | 91 new checks, 143/143 roster UI, 240/240 independent full-object parity vs original 10.4.7 (all valid); 56/56 viewport-route checks, 18/18 inherited scripts PASS |

Latest inherited 18 = 13 legacy + Defense + dynamic Defense + R2 + R2.1 + Defense-off parity. Combined inherited stress 1,300 = 480+280+540. 8 viewport sizes 320×568, 360×800, 390×844, 430×932, 768×1024, 844×390, 1024×768, 1440×900. Actual A/B run, invalid input/recover, contextual isolation, export/stale, catalog filtering, legacy navigation, Core and audit equality, offline Chromium. Earlier path/version-string failures corrected without relaxing numerical assertions; initial UI defects corrected and final logs retained. Tests using preserved historical renderer explicitly enter it; new workspace has its own tests. Native `file://` blocked by environment, offline tested via `set_content` with network disabled, not native Safari/iOS/Android. No formal WCAG, no client equivalence.

Key reference fixtures (not in-game measurements): R2 RFC+Stormrazor consumes one shared charge =180 raw magic; Sundered Sky 110.14→176.224; Titanic 38.5 melee/28.875 ranged; Stormsurge 134 raw at t3, target-death gold25; First Strike 3×100→21 bonus true; Fleet refund32.6784. Shojin Lux Q t0/8 1→2 casts; Malignance ult CD47.83→40.74. Defense DD raw800 mixed→451.4667 post-resist,135.44 deferred; Frozen Heart 10s enemy AS2 21→16 generated attacks; Perseverance stun2→1.8s. Historical QA fixtures in original handoff and archived reports cover Eclipse/Luden/Infinity Orb/Collector/Bloodletter/Navori/Phantom Dancer, R9 Jhin/Graves/Senna/Zeri and R5–R8 resource/cast mechanics. Preserve actual tests, not just these sample numbers.

## 13. Backlog hiện hành — unresolved / technical debt

| Priority / area | Unresolved |
|---|---|
| v1.1 usability | Visual picker/assets, independent runes A/B, stat live resolver, guided preset availability, contextual combo/AA semantics, answer-first results, shared state, model policy; current seven routes not target |
| v1.1 architecture | Distributed stat aggregation, state/packet taxonomy, validation API vs UI, actual inventory vs legacy completed snapshots, normalized export metadata; no production-ready unified mechanism architecture yet |
| v1.2 catalog | 86 item not-executed +29 unclassified, 29 rune not-executed, full applicability/legality, data-driven registry and fixture coverage |
| Champion | 108 lack structured action, 587 missing formula slots, Hwei/Sylas AS, 14 special template cases; alternate forms, full rotations, exact windup/cancel, extra-hit eligibility, charge/cooldown; do not force exhaustive completion before tools |
| Advanced interactions | Sundered Sky + Infinity Edge/special crit; Shojin true eligibility/cast-root auxiliary/unlisted passive; Statikk secondary propagation; Hydra cleave, Stormsurge AoE/MS; movement charge calibration; Malignance geometry/overlap/Corki; Fleet single attack AS/MS; First Strike incoming interruption/reengage |
| Defense & utility | Target healing/shield, full defensive champion scheduler (Garen W 6.1b rework source noted, not integrated), complete lifesteal/omni eligibility & AoE, regen, movement/spacing, CC variants/cleanse/immunity, incoming ordering and Lifeline/client shield/deferral, postdeath/postkill recovery, Maw 70/75 conflict |
| Economy/optimizer | Local beam can be non-monotonic (more gold ≠ earlier core), no exact farm/XP/wave/camp/recall optimization, no unified valuation, no global optimization claim |
| Reliability | Native Safari/iOS/Android, native file open, WCAG, production beam stress where relevant, client calibration, model-error metrics, cross-engine performance |

Missing AS/formula/source conflicts (Hwei Q/W cooldown, Xayah growth, Corki cost, Lee Sin R, Sylas W etc.) preserved in Core/catalog/audit; do not resolve by guessing. Need actual game measurements for timing/proc order/crit/vamp/movement calibration. No client account/telemetry/test capture supplied. No backend, live in-game integration, native app, multiplayer or online publishing requirement. Full rune legality, quantitative client accuracy acceptance, global optimizer and multi-target spec not yet finalized. Session persistence/import policy unchanged. No automatic patch migration.

## 14. Reproduction and release checklist

From extracted **latest** release root (Python 3, Playwright Python, Chromium `/usr/bin/chromium`):

```bash
python dev/build.py
python dev/qa_workspace.py
python dev/run_regression.py
python dev/qa_1047.py
python dev/qa_dynamic_defense.py
python dev/qa_r2_on_r21.py
python dev/qa_r21.py
python dev/qa_off_parity.py
```

These reproduce checkpoint, not v1.1. New v1.1 needs new builder/source, pinned input, dedicated QA, new product metadata; do not run old patches blindly on latest HTML. Historical scripts may require absolute paths/aliases; use original release evidence and correct predecessor. Test outputs are not canonical Core. Update only fixture paths/version expectations when appropriate; if intended behavior changes, document old/new and test both paths. Each parity version loaded in fresh page/context, check real runtime identity/no uncaught errors. Verify exact Core bytes and runtime deep equality; keep selected/unselected proc isolation and numeric finiteness; resource/HP/shield/heal/deferred conservation, no postdeath events. If changing shop algorithm run production beam stress; prior bulk legacy suites reduced beam width. Package HTML, source, audit, QA reports/logs/results, screenshots, manifest; verify CRC/SHA-256 and standalone equality. No fake completion.

## 15. Artifact map and handover validation

New context bundle includes this current document and the exact latest release ZIP under `checkpoint/`. Historical archives under `history/` retain original documentation, source builders/catalogs and evidence for earlier checkpoints. They are references only; do not reopen their superseded roadmap as current work. The standalone latest HTML, QA and screenshot examples are inside latest ZIP; no need to duplicate them in new bundle. Original 10.4.6 context bundle retained because it contains older source/catalog provenance. Bundle manifest records each file's SHA-256 and byte length.

At this handover: verified CRC and manifest entries of all six supplied ZIPs (original context 34, R2 74, R2.1 137, Defense 96, UI refresh 111, rebuild 115; total 567 listed entries). All matched; latest standalone HTML equals ZIP entry. These are integrity checks, not new runtime QA. No source, Core, UI or engine changes made during context transfer; no v1.1 implementation. Prior design wireframes and sample numbers were illustrations, not release behavior. The next chat should start with the checkpoint and this document, consult history only when needed.

## 16. Prompt khởi động chat mới

> Đọc Context Transfer Document mới và các artifact trong bundle đính kèm. Dùng tài liệu này làm ngữ cảnh chính thức của Rift Laboratory, chỉ tập trung nhánh Lab. Checkpoint thực tế là 10.4.7.1 (quy ước v1.0 Foundation); thực hiện milestone v1.1 — Product & Architecture Overhaul trên mã nguồn thực tế. Tổ chức Build Lab, Combat Lab, Knowledge và Settings theo workflow đã chốt; shared research session, live stats, build/rune A/B độc lập, visual/contextual pickers, guided experiments, answer-first results và unified research API. Giữ Rift Core R2, Ranked 7.3g, độc lập với Strategist, các engine/fixture đã QA và lịch sử provenance. Không làm lại phần đã xong nếu không có lý do kỹ thuật, không phát triển micro-revision lẻ tẻ, không tạo coverage hoặc chức năng giả. Dùng công cụ phù hợp để triển khai, xác minh dữ liệu, kiểm thử focused/regression/parity/stress/UI/visual, ghi rõ acceptance PASS/PARTIAL/FAIL/NOT RUN, blockers và giả định. Đóng gói HTML standalone và release ZIP có source, audit, QA, manifest nếu có checkpoint thực sự sử dụng được. Không chuyển v1.2 hoặc tuyên bố hoàn thành v1.1 nếu chưa đạt gate.
