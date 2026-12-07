# RIFT STRATEGIST — CONTEXT TRANSFER DOCUMENT

**Checkpoint chính thức: Rift Strategist v1a** · 29/11/2026

**Baseline kỹ thuật:** v11.0.6.3 — Unified Draft UX, đổi tên thành v1a; không reset dự án, không thay logic chiến thuật. **Milestone tiếp theo: Decision Quality Overhaul**, kế thừa đề xuất v11.0.7 cũ, chưa triển khai. Tài liệu này thay thế Context Transfer Document v11.0.0 về chỉ dẫn, trạng thái và roadmap hiện hành. Các release lịch sử vẫn là bằng chứng truy xuất, không phải backlog hiện hành.

## 0. Chỉ dẫn bắt buộc cho chat tiếp nhận

- Đọc tài liệu này và artifact đi kèm. Tiếp tục nhánh **Strat** từ `Rift_Strategist_v1a.html`, không từ v10.4.5 R2, v10.9.0, v11.0.0 hoặc v11.0.6. Các tên cũ chỉ dùng để truy xuất lịch sử. Nếu thiếu file thực tế hoặc hash không khớp, xác định lại baseline trước khi sửa; không dựng lại một app mới từ mô tả.
- Khi người dùng nói “thực hiện”, “tiếp tục”: triển khai milestone lớn trên mã nguồn thật, nghiên cứu và kiểm thử thích hợp, giao file thực tế trong lượt hiện tại. Không chỉ viết kế hoạch, không phát hành hàng loạt bản tăng vài hồ sơ. Không làm lại phần đã xong nếu không có lý do kỹ thuật. Chạy targeted QA khi phát triển và full regression + stress ở cuối milestone lớn.
- Phân biệt rõ: dữ liệu có nguồn, snapshot/baseline, giả định/heuristic, suy luận chiến thuật, test phần mềm, test thực nghiệm và vấn đề chưa giải quyết. Không bịa coverage, nguồn, số test, hiệu năng hay chức năng. Báo blockers và quyết định tự chọn; không hứa xử lý nền. Dùng tiếng Việt, giữ thuật ngữ Wild Rift/kỹ thuật phù hợp.
- Không mở rộng phạm vi ngoài Draft, Build, Game Plan; Dữ liệu là tiện ích. Không sửa hoặc nhập lại engine nghiên cứu Laboratory vào Strat. Không lẫn checkpoint của hai nhánh.

### Quy ước phiên bản mới

Người dùng yêu cầu đổi tên phiên bản về **1a**. Tên sản phẩm là Rift Strategist v1a. Đây là mốc định danh mới của sản phẩm đã phát triển, không phải bản Alpha viết lại từ đầu. Bản v1a chính là v11.0.6.3 với năm thay đổi text/version literals (title, header, footer thông qua RELEASE_VERSION, STRAT_VERSION và nhãn briefing). Đã sửa lệch nhãn version cũ 11.0.6.2 trong header/briefing.

Không đổi tên hàm legacy, data pack provenance, save schema 91, schema pack 2, storage keys hay version lịch sử của knowledge ledger. Không đổi tên các bản cũ trong archive. Đề xuất quy ước tiếp theo v1b, v1c cho milestone lớn; hotfix v1a.1, v1a.2 nếu thực sự cần. Đây là đề xuất của người biên soạn, **chỉ tên v1a đã được người dùng yêu cầu**; không tự coi toàn bộ hệ ký hiệu tương lai đã được duyệt. Không tự nâng số phiên bản cho mỗi vài thay đổi nhỏ.

## 1. Product charter — quyết định đã chốt

Strat là **pre-game strategic copilot cho Wild Rift Ranked**, giúp trả lời ba câu hỏi: Pick gì? Build gì? Chơi thế nào? Không phải game client, bot, auto-pick, công cụ dự báo thắng, simulator Riot hoặc research platform. Feature freeze từ v11.0.0: đầu tư chất lượng quyết định, dữ liệu, độ tin cậy, UX và performance thay vì tăng tính năng.

| Module | Phạm vi bắt buộc giữ |
|---|---|
| Draft | Ban/pick recommendation, counter, synergy, blind safety, flex, champion comfort, composition, bounded lookahead |
| Build | Archetype, core, thứ tự món, boots, rune, spell, skill priority, situational alternatives, thọt/ngang/xanh, trade-off |
| Game Plan | Mission, win condition, threats, counterplay, lane/contest, strongside/weakside, objective, teamfight, recovery |
| Unified briefing | Một snapshot dùng chung, hiển thị ngắn ngay khi có own pick và export đầy đủ |
| Dữ liệu | Champion pool/mức thành thạo, save, import/export, provenance và giới hạn; không phải module phân tích |

HTML standalone, offline, mobile-first, không cần server/API key/network. Bắt đầu với draft trống, không ép nhập đủ 10 tướng, không tự điền pick/ban. Tôn trọng thao tác của người chơi, giảm cuộn và chuyển tab, giữ thông tin quyết định ngay tại nơi cần. Native mobile chưa được QA; không tuyên bố app đã tối ưu hoặc được chứng nhận trên thiết bị thật.

## 2. Ranh giới Strat – Laboratory

| Strat (pre-game) | Laboratory (research, ngoài trận) |
|---|---|
| Identity, role, meta, chiến thuật, interaction có điều kiện | Combat simulation, DPS/TTK, damage attribution, survivability |
| Build tương thích, archetype, core, item tình huống | Item/rune proc, AS/cooldown/stack simulation, rotation, Structured Cast |
| Power spike định tính, macro, team mission | Ability formulas, base stats/growth, purchase search, economy/recall |
| Composition label, pick explanation | Team DNA định lượng, Power Curve, raw scoring diagnostics, calibration dashboard |

Hai nhánh có kiến thức chung về game; chỉ nhập **kết luận chiến thuật có provenance** hữu ích cho Strat, không đưa cả engine Lab trở lại. Giữ Rift Core R2 và Ranked 7.3g, không thay đổi nhánh Lab. Ý tưởng shared core chưa có repository chung độc lập. Lab không phải dependency runtime của Strat. Checkpoint Lab R2 trong bundle gốc là lịch sử lúc tách nhánh, không phải xác nhận bản Lab mới nhất ở chat khác. Handoff `Rift_Laboratory_Strat_11_0_2_handoff.zip` bảo toàn dữ liệu/mã chẩn đoán đã tách; chưa merge vào Lab mới nhất. Các mục nghiên cứu chi tiết trong tài liệu gốc/R2 archive không còn thuộc critical path của Strat; không yêu cầu hoàn thiện mọi ability formula/proc để release Strat.

## 3. Dữ liệu và epistemic rules

- Data lock: **Ranked patch 7.3g**, CN Master+ snapshot **27/11/2026** theo metadata. Đây là snapshot lịch sử, không live meta API; nếu đổi patch phải xác minh lại roster, item, rune, meta, cơ chế, strategic rules và patch compatibility. Không trộn AAA ARAM hoặc LMHT PC vào Wild Rift.
- Runtime roster **143** (`NAMES`); 228 champion–role supported; 715 tổ hợp nhập được (487 off-role). Off-role hợp lệ về cấu trúc không đồng nghĩa pick được khuyến nghị. 181 meta rows; 44 archetype templates / 22 champion–role keys theo baseline; 103 recommendation items / 119 catalog rows, 47 nguồn foundation. 144 stat/720 ability rows trong pack lịch sử gồm reference record ngoài roster; không lấy 144 làm số tướng draft.
- Pack schema 2: `schema`, `targetPatch`, `sourceVersion`, `sources`, `abilities`, `items`, `runes`, `patch`. Ability chỉ giữ slot/name/cd tham chiếu; stats/growth/scaling/cost/range/CC duration đã chuyển khỏi Strat. Không simulator, không purchase components/recipe tree ngoài những catalog entry cần cho build. Source metadata có thể còn nhắc nguồn lịch sử; không chứng minh mọi record đã audit. Pack v11.0.6 (SHA-256 `7f86e07d1a9d5a008c02889da6c44fce4b8598ba0d6ffd18373fad8787fd01ed`) giữ nguyên đến v1a. Các nguồn chính: Riot Wild Rift patch notes, WR Wiki, WRstats, Wild Rift Tools, WildRiftFire, Tencent CN mirror; kiểm tra nguồn theo record. Nguồn có lúc chỉ có search excerpt, phải đánh dấu phạm vi xác minh.
- Meta WR/PR/BR là aggregate theo role/rank/patch; WR được điều chỉnh theo PR trong meta scoring, BR hỗ trợ ban. Không biến WR đơn tướng thành pairwise matchup WR. Chưa xác minh được dataset pairwise 7.3g đủ role/rank/sample size/denominator. Không trộn sample 7.3b. Không tự tạo win rate, hard counter, numerical score hoặc điền missing như neutral đã được chứng minh.
- Evidence tier: 25 hồ sơ cặp cụ thể có nguồn (15 đối phương, 10 đồng minh); phần lớn là suy luận từ cơ chế, Xayah–Rakan có cơ chế riêng được Riot mô tả. Không có direct pair experiments được kiểm nghiệm trong game. 19 rules với curated target sets, 10 primary tactical patterns, 143/143 profile, 584 enemy + 303 ally unique group relations loại overlap exact; 115/143 tướng có group relation, 28 còn lại có profile guidance. 226 distinct enemy pairs chung ít nhất một supported role, 274 role-specific pair occurrences. Không gọi 887 quan hệ là matchup xác minh. 40.612 ordered matrix cases = 143 × 142 × 2, là test eligibility/direction chứ không phải trận.
- Numerical MATCH coverage lịch sử: 28/5.367 same-role nonzero unordered rows (~0,52%), unchanged. Đây là mẫu số audit cũ; đừng trộn với distinct pairs (ví dụ 4.659 trong audit trước) hoặc directed occurrence counts. Còn 18 direct counter rows, 20 counter-tag rules, 36 explicit synergy pairs theo audit v11.0.0; kiểm lại bằng code trước khi dùng làm số liệu mới. Coverage thiếu không có nghĩa app chỉ hiểu 0,52%; cũng không có nghĩa matchup missing đã được xác nhận cân bằng.

## 4. UX và workflow hiện hành (không được hồi quy)

### 4.1 Bố cục và mặc định

Chỉ còn 4 tab: **Draft / Build / Game Plan / Dữ liệu**. Không có Settings riêng. Inline Cấu hình trận nằm đầu Draft (mode, side, role cá nhân, slot cá nhân). Advanced disclosure chứa intent, search depth, meta weight. Setup mở trước lượt pick đầu, tự thu gọn sau lượt pick đầu; tôn trọng thao tác mở/đóng thủ công qua rerender. Reset disclosure khi New Match hoặc đổi mode đã xác nhận. Ban Phase trước recommendation khi bắt đầu; sau lượt pick đầu recommendation/ghi nhận pick thực tế trước Draft Room, chỉnh ban thu gọn phía dưới; Quick 5v5 cũng recommendation trước board. Giữ own-pick brief và composition warnings ở ngữ cảnh thích hợp. Không buộc kéo qua lại để chọn tướng.

**Fresh defaults thực tế:** `mode:'draft'` (S-draft), `side:'B'`, `role:1` (Jungle), `slot:5`, `weight:30`, `depth:2`, `buildMode:'adaptive'`, `redNear:'unknown'`, `onlyPool:false`, `intent:''`, picks/bans/pool/plans trống. Depth 0 Quick, 1–3 bounded lookahead; depth 3 opt-in. Risk Preference đã bỏ cả UI/state/scoring option; dùng hệ số Balanced cũ cố định, không còn Safe/Carry. Legacy risk bị bỏ qua. Config/saved explicit mode/weight vẫn giữ; 30% và S-draft chỉ là fresh defaults. Meta weight không phải xác suất thắng. Không thêm lại risk preference.

### 4.2 Nhập và sửa draft

- S-draft order B1, R1, R2, B2, B3, R3, R4, B4, B5, R5; không bỏ lượt. Mỗi bên tối đa 5 ban, không trùng pick/ban. Người dùng ghi nhận lựa chọn thực tế; không tự pick. Auto/Flex `r:-1`; own pick phải role đã chọn. Phe/role/slot khóa khi S-draft đã bắt đầu; điều chỉnh depth/weight/intent giữ picks. Mode switch nếu có picks/bans/pending draft yêu cầu xác nhận; hủy giữ nguyên, đồng ý xóa draft không tương thích. Không tự xóa khi đổi tab.
- Chạm tên tướng đã pick để **thay trực tiếp tại slot** dù draft đủ 10; không Undo các lượt sau. Fixed role giữ nguyên, flex giữ nếu feasible, nếu chỉ một legal role thì dùng; nếu nhiều off-role explicit assignments cần set role trước. Không duplicate/banned; invalidation của archetype override và applied build cũ đúng khi đổi tướng; Build/Game Plan recompute. Undo xóa lượt cuối. Quick mode nhập theo slot lane, guided entry opt-in, own slot rồi các cặp lane trống; close/Escape/manual navigation dừng, không autofill.
- Intent = tướng dự định chơi theo trận, dùng để phân tích protection ban; không khóa pick. Pool/mức thành thạo là preference dài hạn, CRUD tại tab Dữ liệu. Biết chơi/Quen tay/Main = 1/2/3, comfort bonus lịch sử +2/+4/+6 điểm heuristic. Only-pool giới hạn ứng viên, không làm tướng ngoài pool biến mất khỏi ghi nhận thực tế. Không ép thiết lập pool.

### 4.3 Bản giao diện trên chat

Có prototype chat tương tác để ghi nhận ban/pick, role, config, pool và edit. Đây **không phải full HTML engine nhúng trong chat**: bấm phân tích gửi State JSON thành lượt chat mới; phải chạy engine thật trên artifact, kiểm tra validity, không tự điền tướng hoặc thay kết quả bằng phỏng đoán. Prototype chưa đồng bộ import/save/resume, chưa tự tính tức thời, chưa chứng minh parity toàn bộ UI/role legality. Bản HTML vẫn là source of truth. Không coi prototype là release riêng hoặc bắt buộc tiếp tục phát triển nó. Nếu làm chat UI tiếp, adapter phải lấy roster/role/schema từ engine, không copy danh sách thủ công rồi gọi là tương đương. State chat không phải Save JSON hoàn chỉnh; merge với `cp(DEFAULT)` để bổ sung metadata/pack defaults (không bổ sung picks) rồi `validateState`, `reindex`, chạy engine.

## 5. Kiến trúc kỹ thuật và invariants

Các tên hàm có suffix legacy, tìm định nghĩa và override cuối cùng; không refactor tất cả chỉ vì đổi tên version.

**State/integration:** `DEFAULT`, `S`, `NAMES`, `LANES`, `roles`, `solve`, `line`, `validateState`, `reindex`; `stratContext`, `stratDecision108()`, `alerts108`, `briefingCard108`, `stratBuild`, `stratPlan`, `stratBrief`, `planProfiles107`. Shared per-render decision snapshot, recompute khi state đổi/export; không persistent stale cache. Một own pick đủ xuất build/plan, partial phải ghi phạm vi. Role solver weights là heuristic phân vai, không phải xác suất quan sát. Enemy archetype dự kiến. Không suy diễn live HP/wave/priority/cooldown/gold/position/items từ draft. Composition label sau >=3 known picks bên đó; phase advantage/complete alerts đòi đủ điều kiện, không mặc định 10/10 đồng nghĩa roles fixed.

**Draft:** `draftScore106`, `draftCandidates106`, `draftSort106`, `roleWeights106`, `draftContext106`, `banDetails106`, `banRank`, `pickExplanation106`. Cùng scorer Quick/S-draft; meta, identity, marginal composition, weighted lane matchup, blind safety, future counters, flex/pool/comfort và missing data. Sort raw rồi clip nếu cần, numeric index đã bỏ khỏi UI, không phải win probability. Diminishing returns frontline/engage/peel/DPS/waveclear/poke/anti-tank/lockdown; damage imbalance penalty bounded. Ban pressure proxy, intent/pool protection, flex, own-pick penalty không tuyệt đối. Future counters lọc used/banned/role đóng; không đảm bảo legal continuation. Lookahead tối đa 10 root, prefilter 7, 2 branch/node, adjustment ±8; không exhaustive tree. Negative blind prior không được giảm bất hợp lý chỉ vì lộ enemy lane. Blind label 3 trạng thái known/open/uncertain theo các role assignment khả thi, unrelated flex không làm mất matchup đã biết.

**Build:** `choice105`, `base105`, `candidates105`, `replace105`, `stratOrder105`, `tempo105`, `evidence105`, `alternativesUI105`, `buildBase`, `planFor`. Chọn archetype từ known opponent/ally signals (frontline/dive/lockdown/peel/poke/auto), không chờ đủ 3 picks nếu thực sự đủ tín hiệu; manual override ưu tiên kể cả base mode. Không tự đổi ở blank draft. Lane-dependent rules yêu cầu role rõ. Bảo vệ 2 core non-quest; tối đa 1 auto replacement ở slot sau; exclusive groups, legal runes, quest support, Smite đúng role, alternative nêu món bị thay (max 4). Không cộng dồn mọi alternative. Anti-heal/anti-shield là early team-level check khi nhiều nguồn, không ép mua cả hai hay phá core; chưa biết đồng đội sẽ mua. Poke lane có thể đổi Bone Plating → Second Wind nếu rune page hợp lệ. Boots defensive/early theo ngữ cảnh. Không mua đồ theo simulator; template authored heuristic, không chứng minh tối ưu. Yi onhit/bruiser, Jax AD/AP sustain, Diana burst/sustain, Volibear tank/AP, Pantheon bruiser/lethality và các variance Gragas, Malphite, Jarvan IV, Sylas, Varus, Kayn, Viego, Shyvana, MF, Kai'Sa giữ. Kayn form giả định, Yi bruiser vẫn follow-up/reset, lethality ADC là poke. Resource-aware baseline/fallback: tránh mana item lãng phí cho manaless (Frozen Heart chỉ chấp nhận khi aura hữu ích trước auto-heavy, ghi mana trade-off; Blackfire Torch/Luden fallback đã sửa). Không blanket-ban Frozen Heart.

**Game Plan:** `roleKind107`, `threat107`, `lanes107`, `fight107`, `planRule107`, `stratRoleMission`. Mission reset/frontline/sustained DPS/burst/poke/peel/control/follow-up; composition front-to-back/protect carry/hard dive/wombo/poke-siege/split push/early tempo, near-tie qualify. Phân biệt primary/conditional/secondary engage, space creator, defensive frontline, follow-up; Malphite tank/Nautilus primary, Jarvan/Hecarim conditional, Diana/Yasuo secondary, Mundo/Singed space, Shen/Braum defensive, Yi/Viego follow-up (theo ngữ cảnh, không hardcode tuyệt đối). Fight carry khác side carry; protect đúng nhiệm vụ. Strongside yêu cầu đủ 3 matchup lane, top score >0 và gap >=2; all-negative/zero/tie/missing không strongside, có thể ghi cơ hội gank tương đối. Jungle path cần strongside và buff orientation; không dự báo route địch. Objective prepare wave/reset/vision → position theo comp → check quân số/cooldown/Smite. Low frontline/initiator/peel/damage warnings qualify win condition và objective; không ép đổi build, Malphite AP không thay tanker. Ngưỡng heuristic, chưa calibrated.

**Knowledge:** exact evidence từ v11.0.3–4, `KN115` và các helpers v11.0.5–6. Primary tactical patterns short trade, extended duel, burst/pick, poke/siege, zone control, engage/counter-engage, peel/protection, DPS/spacing, tempo/roaming, scaling. Primary classification là giản lược, không khóa archetype. 19 rules curated gồm anti-dash vs blink/unstoppable, anti-auto vs spell, projectile defense, anti-reset, anti-dive, CC shields/immunity, interruptible channels, kite/siege, airborne/Braum stacking/Pix/ball carrier/Galio/engage-follow-up/protect-carry/frontline-poke. Provider-specific advice và exceptions; không blanket anti-dash cho Ezreal/Kassadin/Malphite/Vi/Yi, không suy diễn mọi cast. Jax/Shen/Teemo/Nilah/Rammus không chống mọi sát thương; Morgana E khác Sivir E; Olaf có timing. Exact pair supersedes generic cùng cặp; ưu tiên **risk > favorable counter/synergy** giữa các cặp, exact trước grouped trong cùng kind. Candidate disclosure max 2; selected Draft card max 1; Game Plan max một enemy + một ally; briefing giữ exact và thêm relevant risk. Không để synergy Alistar che Poppy risk của Yasuo; không để Jax vs Yi favorable che Teemo threat. Lane fallback chỉ suppress trùng nội dung đang hiện. Không đổi scoring vì group rule, không tăng numerical coverage giả. Role-specific lane/duo advice chỉ khi role đủ chắc, duo cần đủ hai cặp; teamfight interaction vẫn có thể dùng known identity. Build context text chỉ giải thích archetype/alternative thật, không gọi item không có trong kết quả là đã đề xuất.

**Data/save compatibility:** save schema 91, prefs `rift-strategist-v10a`, draft `rift-strategist-draft-v82`, TTL 20 phút, fallback legacy keys; pack `rift-strat-foundation-73g-v112`, đọc v109/Lab fallback và reset sentinel, chỉ write key Strat riêng. Còn nguy cơ prefs/draft shared origin Lab; không đổi keys không có migration. Pack schema 1 import projection sang 2, không overwrite Lab/full pack; validate retained fields, không audit discarded research fields. Save JSON tối đa 5 MB, whitelist, patch mismatch/invalid pick/plan rejected; valid import kể cả empty thay draft, invalid không mất state. CSV tối đa 200k ký tự. Old Settings tab IDs normalize Draft. Storage failure báo trên main tab, export fallback/retry; clipboard fallback TXT. Dữ liệu tab giải thích Save JSON (trận/preferences), Meta CSV (WR/PR/BR), Data pack JSON (catalog/reference); không cần thao tác nếu chỉ chơi ranked.

## 6. Tiến độ đã hoàn thành — không làm lại

| Checkpoint lịch sử | Kết quả đã triển khai |
|---|---|
| 10.3.0–10.4.5 R2 | Roster/foundation, research platform; nghiên cứu bảo toàn trong Lab archive |
| 10.4.6–10.9.0 | Scope reset; tích hợp Build, Draft, Game Plan, shared snapshot; trim simulator, guided entry |
| 11.0.0 | Final production software QA; feature freeze; independent stress review phát hiện backlog |
| 11.0.1 | P1-01 resource-aware, P1-02 mission/engage/fight carry, P1-03 strongside, P2-01 urgency; 8/8 suites, targeted 3.726 checks |
| 11.0.2 | Scope Trim: data pack schema 2, research metadata và numeric diagnostics chuyển ra; Lab handoff; 528/528 decision parity |
| 11.0.2.1 | Final Cleanup: dead renderers, bỏ numerical index, disclosure; giữ helper canonical8 cho CSV/save; 239.279 checks |
| 11.0.3–11.0.4 | Evidence ledger +12 rồi +13 cặp; tổng 25, 32 source records; không đổi scoring |
| 11.0.5 | Comprehensive Strategic Intelligence: roster-wide profiles, 19 rules, 852 group relations, role-specific guidance; 286.551 checks |
| 11.0.6 | Validation: 12 provider mechanics review, 887 relations, risk priority và flex labels; audit generalist; 289.225 checks, chưa empirical calibration |
| 11.0.6.1 | Recommendation trước board, bỏ risk, defaults S-draft/30%, tab Dữ liệu; 67 UI checks, 120 ranking parity, 49.457 stress checks |
| 11.0.6.2 | Direct pick edit cả partial/full S-draft; 32/32 targeted checks |
| 11.0.6.3 | Unified Draft UX, gộp Settings vào Draft, pool sang Data; 65 + 32 targeted checks, 49.457 stress checks |
| **v1a** | Đổi tên nhất quán, không đổi chiến thuật; tái chạy 65 + 32 + 13 targeted/rename checks, 110/110 PASS; checkpoint mới |

Các đề xuất v11.0.3/4 mở rộng từng cặp nhỏ đã được thay bằng batch-based knowledge workflow từ v11.0.5. Không cần quay lại chiến lược increment 10–15 cặp/release. Research engine, numeric dashboards, Settings tab, Risk Preference đã bị loại; không phục hồi. Mọi QA lịch sử giữ đúng version mà nó kiểm tra.

## 7. QA evidence và giới hạn

### Last full inherited regression: v11.0.6

| Suite | Assertions |
|---|---:|
| Draft | 127.538 |
| Build | 12.173 |
| Contextual Build | 4.305 |
| Game Plan | 21.046 |
| Unified integration | 13.221 |
| UI | 10 |
| Trim/UX/parity | 594 |
| Final production | 7.226 |
| Regression subtotal | 186.113 |
| Stress | 49.387 |
| Focused strategic | 3.726 |
| Scope | 21 |
| Cleanup | 32 |
| Evidence | 1.092 |
| Multi-context | 28 |
| Knowledge | 46.362 |
| Validation/ranking | 2.464 |
| Total | 289.225 |

16 script runs PASS, 600/600 core parity, 585/585 ranking sensitivity parity, 100/100 exact fixtures, 528/528 inherited core parity, 40/40 ranking/ban parity, 52 targeted validation. Stress seeds 17,73,110,2026,271828, 150 full drafts/1.650 perspectives/200 S-draft turns. v11.0.6.1–3 là hotfix UX: full 16-script suite chưa rerun trên các defaults mới và bỏ risk; stress 49.457 checks đã chạy tại 11.0.6.1 và 11.0.6.3, 227/228 supported combos observed trong mẫu v11.0.6.1 (không khẳng định exhaustive). 11.0.6.3 kiểm thử 320/390/768/1280 px. Không cộng các checks lặp thành số trận độc lập.

### QA mới khi đổi tên v1a

- SHA-256 baseline 11.0.6.3: `8c2956f7acedfc754e6b231b67b6fab5e6810b19d480989ec0b813e59b803799` (461.928 bytes), khớp archive manifest và file standalone.
- SHA-256 v1a: `f50128c249a0e2ddc4b458fb9a527da6ef7a5efdf6ae78f718cbed1f48d71696` (461.906 bytes). Script `dev/rebrand_v1a.py` kiểm hash đầu vào, chỉ thay đúng năm chuỗi. Knowledge source version, schema, storage, scoring không đổi.
- Đã chạy lại `qa1163.py` 65 checks và `qa1162.py` 32 checks trên v1a, `qa_rebrand.py` 13 checks (title/header/footer/brief v1a, defaults/schema, ban parity, full-flex decision parity, role solver parity, offline/no errors). JSON raw ở `qa/`; 110/110. Full stress và 16-script regression **không rerun trong lượt rebrand**; không ghi nhận những test cũ như mới.
- Chromium + Playwright, injected localStorage; không native Safari/Android, keyboard/system clipboard/file-origin storage thực, chưa full CSV/data-pack import regression sau UX hotfix. Chưa real-match backtest, pairwise calibration, full independent spell audit, current live meta refresh hoặc exhaustive dead code. Không có benchmark mới trên thiết bị thật. Mọi PASS chỉ giới hạn software checks tương ứng.

## 8. Backlog ưu tiên — milestone lớn kế tiếp (Decision Quality Overhaul)

Mục tiêu: chất lượng quyết định, không tăng scope. Tên milestone kế thừa v11.0.7 cũ; đề xuất v1b nếu chọn ký hiệu theo chữ. Chưa triển khai. Không tự chia ra hàng loạt patch chỉ để tăng version.

### P0 — Regression debt và contract audit

Cập nhật test harness lịch sử để set mode/weight/role rõ ràng; bỏ assertions yêu cầu risk modes đã bị loại nhưng vẫn giữ phép đối chứng Balanced khi hợp lý. Kiểm thử toàn bộ 16 script và các UX scripts hiện hành, cả import/export/legacy migration, save/resume/storage failure, role assignment, ban/pick edit, default settings, tab navigation, offline, responsive. Không sửa app chỉ để thỏa kỳ vọng cũ đã bị thay đổi có chủ đích. Test version labels nay là v1a hoặc release mới, historical ledger version giữ nguyên. Chạy targeted ngay khi tái hiện lỗi; full regression cuối milestone.

### P1 — Adaptive Build under flex-role uncertainty (mới phát hiện, ưu tiên cao)

Fixture thực tế từ người dùng, được tái chạy ở lượt rebrand: Blue B3 Master Yi Jungle, S-draft, 30%, depth 3, adaptive, redNear Baron. Ban B: Alistar, Aurelion Sol, Annie, Akshan, Ashe; ban R: Bard, Caitlyn, Camille, Braum, Corki. Picks: B1 Cho'Gath, B2 Jhin, B3 Master Yi (r=1), B4 Heimerdinger, B5 Gragas; R1 Gnar, R2 Galio, R3 Brand, R4 Diana, R5 Miss Fortune (tất cả ngoài own pick r=-1). `validateState` PASS, `solve` B=2/R=3 feasible assignments. 10/10 tướng đã biết nhưng briefing Provisional/Draft tạm thời vì role ambiguity. Không mặc định phân bổ dự kiến là xác nhận role.

Kết quả engine hiện tại: on-hit DPS, Long Sword → Kraken Slayer → Berserker's Greaves → Guinsoo's Rageblade → Blade of the Ruined King → Terminus → Death's Dance; core Kraken+Guinsoo; Lethal Tempo / Brutal, Cut Down, Legend: Alacrity, Bone Plating; Flash+Smite; Q E W Q R / Q>E>W; không có situational alternative, lý do giữ core tham chiếu. Reset carry, Gragas primary engage/peel, Jhin fight carry; Galio W, Diana E, Brand Q là threats. Đây là output thực tế, không phải xác nhận build tối ưu. Raw fixture/decision/brief trong `qa/rebrand_QA.json`. Ban fixture trước đó chỉ Alistar banned, intent Yi: Rammus 36,9254; Nocturne 31,6511; Malphite 30,1125; Skarner 26,6349; Sylas 26,2535; Shen 25,7718; Morgana 24,1473; Zyra 22,0064; điểm heuristic, không win probability.

**Vấn đề:** cần tách "đã biết danh tính tướng" khỏi "đã xác định lane" để adaptive build và team-level threat sử dụng các tín hiệu không phụ thuộc lane. Không kết luận nguyên nhân chỉ từ output: audit `choice105`, `candidates105`, `planProfiles107`, `stratContext`, các gate `confirmed`/`fixed` và override thực tế để tìm root cause. Có thể không nên đổi core dù nhận biết nhiều CC/AP; cần giải thích trade-off và đưa alternative có thật nếu phù hợp, không ép mua kháng phép chỉ vì danh sách tướng. Không giả định archetype địch hoặc damage split chắc chắn. Acceptance: paired flex vs resolved-role, same known identities, partial vs full, deletion, both sides, manual/base, manaless, all core/rune legality, max 1 auto replacement. Xác nhận các advice lane-dependent vẫn abstain khi unknown; team-level advice không bị mất vì unrelated flex. Build/Game Plan/brief đồng nhất. Ghi rõ intended deltas. Chưa có kết quả fix nào.

### P1-04 — Evidence quality / empirical validation (còn mở)

Infrastructure, 143 profiles, 19 rules và 25 exact records đã có; **không làm lại**. Audit curated membership/exceptions/role dependence; ưu tiên interaction ảnh hưởng quyết định (dash/blink/unstoppable, projectile type, anti-auto vs spell, immunity/channel, follow-up, power window, duo pairing). Bổ sung theo nhóm/batch, giữ nguồn theo actor/mechanic, kiểm tra patch, role/rank, sample. Không buộc full pair coverage, không lấy group inference làm direct experiment. Nếu có dataset trận thật, tách train/held-out, so matchup WR với baseline WR, sample size/confidence, selection/role confounds; nếu không có, chỉ expert-rated scenario với rubric rõ, không gọi empirical. Không bịa số liệu hoặc đổi scoring vì muốn coverage đẹp.

### P2-02 — Ranking / specialist vs generalist calibration (audit xong, tuning chưa làm)

Audit v11.0.6: 65 contexts (5 blank, 60 generated partial, all roles) × 3 weights × 3 risk settings lịch sử = 585 lists, 25.758 candidate rows. Generalist top1 54/65 ở weight0 Balanced; 56/65 ở 50 Balanced (16 unique top1/43 unique top5; Shen 14, Braum 12, Galio 8); 27/65 ở 100 Balanced (6 unique top1/27 unique top5); weight50 Safe 58/65, Carry 54/65 (hai modes nay bị bỏ). Không phải phân phối trận thật, không chứng minh bias sai; meta ảnh hưởng đáng kể hơn risk trong mẫu này. Default hiện 30%, cần audit lại weight 30 và sensitivity theo config hiện tại, không dùng 50 như default.

**Mục tiêu:** xem marginal composition và saturation có cộng nhiều utility tags quá mức không; specialist đúng điều kiện cần được cân nhắc hợp lý, generalist không bị phạt tùy tiện. Review raw score decomposition, blank/partial/full draft, cả hai phe, roles, intent/pool/comfort, ban và lookahead legality, thiếu meta/uncertainty. Thiết lập bộ tình huống curated có expected direction + lý do + uncertainty, review độc lập nếu có; phân biệt structural correctness, expert judgment và actual outcome. So A/B và held-out; không optimize top1 diversity như mục tiêu duy nhất, không tự gán win probability. Chỉ thay trọng số khi có cơ sở và trade-off rõ. Audit này là research nội bộ/hand-off Lab nếu cần, không dựng calibration dashboard trong Strat.

### P2-03 — Readability, performance và native device QA (còn mở)

Giữ UX 4 tab, inline setup, direct edit, recommendation trước board, compact briefing (mission/core/1–3 threats/win condition) và full export. Kiểm tra luồng nhập nhanh, focus/scroll stability, modal keyboard, touch targets, reduced motion, fallback save, file import; test trên iOS/Android thật nếu có môi trường. Depth 2 default, depth 3 opt-in; đo latency end-to-end trước khi tối ưu. Chưa exhaustive dead code; dọn chỉ khi chứng minh unused và test migration (canonical8 là ví dụ helper tưởng thừa nhưng cần). Không thay storage keys chỉ vì rebrand; nếu isolate Lab/Strat cần migration/reset tests bảo toàn dữ liệu. Chat UI prototype không thay HTML; chỉ mở rộng khi người dùng yêu cầu, không giả lập engine.

### Positive controls phải bảo toàn

- Yi vs Vi/Nautilus contextual bruiser, vs Mundo/Braum on-hit, manual onhit thắng auto; xóa enemy về baseline. Yi vẫn reset/follow-up; không primary opener. Negative blind prior không biến mất vô lý khi enemy lane lộ; fixture cũ Yi −11,4 vs Jarvan +10,2 là baseline index, không phải calibrated constants.
- Jarvan tank/utility khi thiếu frontline, bruiser khi có Malphite; Malphite AP giữ override + burst + thiếu durable engage, tank đổi mission; MF lethality poke. Lux antiheal/antishield alternative legal, core protected; Shen manaless resource exception đúng; all-negative lane không strongside; Fiora side carry vs Tristana fight carry. Flex Gragas chưa xác định lane không giả định matchup.
- Yasuo+Alistar vs Poppy risk không bị synergy che; Jax vs Yi+Teemo không bỏ Teemo; unrelated flex không làm Yasuo vs Yone fixed Mid thành blind; remove picks clears stale advice. Poppy no blanket anti-blink; exact ledger precedence; provider provenance đúng. 10 picks không tự đồng nghĩa full role certainty.

## 9. Runbook, artifact và bàn giao

Bundle mới chứa canonical document + HTML v1a + scripts rename/targeted QA + raw QA + manifest; thư mục `history/` chứa release archives cần để tái lập full regression và context gốc. Giữ archive gốc bất biến; đọc historical QA làm evidence, không dùng chỉ dẫn roadmap cũ làm hiện hành. Không cần giải nén Lab nếu chỉ chạy Strat. Bản standalone có thể mở ngay trong browser thực thi JS; trình preview tĩnh không nhất thiết chạy app.

**Rebuild/QA v1a** (tại root bundle, sau khi lấy baseline 11.0.6.3 từ release archive):

```bash
python dev/rebrand_v1a.py /path/Rift_Strategist_v11_0_6_3.html Rift_Strategist_v1a.html
python dev/qa1163.py Rift_Strategist_v1a.html
python dev/qa1162.py Rift_Strategist_v1a.html
python dev/qa_rebrand.py /path/Rift_Strategist_v11_0_6_3.html Rift_Strategist_v1a.html
```

Python 3 + Playwright + Chromium `/usr/bin/chromium`. Mở manifest để kiểm hash. Last full regression scripts trong v11.0.6 release: `qa106_107_108.py`, `qa106_build_107_108.py`, `qa106_context_107_108.py`, `qa107_108.py`, `qa108.py`, `qa108_ui.py`, `qa109.py`, `qa110.py`, `qa111.py`, `qa112.py`, `qa1121.py`, `qa114.py`, `qa114_multi.py`, `qa115.py`, `qa116.py`, `stress111.py`; `run116.sh` liệt kê dependencies. Stress mới phù hợp defaults trong v11.0.6.3 `dev/stress1163.py`. Đọc argv/source trước khi chạy; một số hardcoded `/mnt/data`, output paths/version expectations cần chỉnh bản sao. Không ghi đè historical QA results. Gộp UX scripts mới và các fixtures mục 8. Đối chiếu baseline thật, tạo file mới, deterministic patch/build script. Test intended changes vs untouched decisions; không yêu cầu toàn bộ outputs giống nếu sửa chiến thuật có chủ đích. Gate: finite/legality, core/rune/support/Smite, manual, partial/full/off-role, both sides, mode/role edits, save/import/expiry/storage failure, no external required requests, responsive, briefing parity, positive/negative fixtures, 5-seed stress. Báo cáo số test thực sự chạy, blocker và limitations; đóng HTML + release ZIP + QA Markdown/JSON + SHA manifest.

**Nguồn tổng hợp:** context gốc, historical QA/manifest/release archives v11.0.0–v11.0.6.3, evidence/knowledge ledger, source HTML, yêu cầu UX của người dùng, và fixture chạy engine ở cuối chat. Tên mới và QA rebrand được xác nhận trong lượt bàn giao này. Không web refresh hoặc game-client verification trong lượt này. Các số liệu lịch sử là báo cáo theo version, không phải QA mới v1a. Nếu có mâu thuẫn giữa mô tả và source thực tế, kiểm tra source + raw evidence; ghi rõ discrepancy thay vì sửa âm thầm.

### Prompt khởi động chat mới

> Đọc toàn bộ Rift Strategist v1a Context Transfer Document và các artifact trong bundle đính kèm. Sử dụng tài liệu này làm ngữ cảnh chính thức của dự án Strat. Tiếp tục từ checkpoint thực tế Rift Strategist v1a (kế thừa v11.0.6.3), thực hiện milestone lớn Decision Quality Overhaul, ưu tiên regression debt, adaptive build khi flex role, chất lượng ranking và specialist/generalist, cùng các acceptance criteria đã ghi. Giữ Ranked 7.3g, Rift Core R2, Laboratory độc lập và phạm vi Draft / Build / Game Plan. Không thêm simulator, không hồi sinh feature đã cắt, không làm lại phần hoàn thành. Thực thi trên mã nguồn thật; dùng bằng chứng có nguồn, regression/stress, đóng gói release mới; phân biệt software QA với empirical validation. Không tạo coverage hoặc chức năng giả. Sử dụng quy ước tên mới, không tiếp tục tăng chuỗi 11.0.x.
