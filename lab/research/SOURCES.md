# Dữ liệu trận đấu Wild Rift: danh mục nguồn và cách nhập

Tài liệu tham chiếu P0 cho nghiên cứu CSE, không phải roadmap thứ hai. Roadmap và quyết định hiện hành ở [docs/ROADMAP.md](../../docs/ROADMAP.md). Khảo sát 02/01/2027, baseline `04557f7ecd5272c91e98b8096dfb350cd3928bc3`, bản game 7.3i. Không thu thập hàng loạt, tạo tài khoản, liên hệ hay mua dịch vụ. Không chép bảng số liệu của bên thứ ba, mã nguồn không cấp phép hoặc hồ sơ người chơi vào Git.

## Dữ liệu đã có

`node lab/research/inventory.mjs` in số lượng và SHA-256 của 26 bảng Core/App đang dùng; không gọi mạng. Ở baseline:

| Bảng | Loại bằng chứng, thời điểm, phạm vi | Khoảng trống / cách dùng |
|---|---|---|
| `core/champions.json`, `levels.json`, `ranks.json`, `words.json` | 144 tướng, 144 nội tại + 576 chiêu, số liệu ảnh chủ dự án 7.3h, sửa theo Riot 7.3i, một phần nguồn lưu Tencent (xem [Core](../../core/README.md)) | Dữ kiện cơ chế, không phải trận; trường ước lượng/mâu thuẫn giữ nguyên trạng thái |
| `core/items.json`, `shop.json`, `itemSources.json`, `runes.json`, `spells.json`, `map.json` | 118 món, 48 thành phần, 52 ngọc, 9 phép và luật bản đồ; nguồn theo từng trường trong Core | Dữ kiện cơ chế; **không chuyển trang bị trước 8.0** |
| `app/data/meta.json` | 27/12/2026, Tencent CN Cao Thủ+, 185 dòng: Baron 40, rừng 46, giữa 44, Rồng 22, hỗ trợ 33; 139 tướng. 5 dòng bổ sung khác rank/queue/ngày/nguồn, gồm Nilah WRstats Global | Win/pick/ban %, thiếu mẫu số, khoảng lấy mẫu, patch được khai riêng trong dữ liệu; chỉ tham chiếu meta. Ngưỡng xuất hiện khoảng 1% làm thiếu pick hiếm, 5 dòng phụ không được nhập chung |
| `app/data/counters.json` | 500 cặp khác nhau nếu bỏ hướng, 144 tướng; nhãn cơ chế viết tay và một phần đối chiếu SeeMeta, CN Kim Cương+, 12/2026 | Không có số trận, thắng, phân tầng, ngày từng cặp; thiên lệch chọn cặp. Chỉ regression/exploration, không dùng làm ground truth chiến thắng thật |
| `app/data/synergies.json` | 108 cặp khác nhau, 67 tướng, 216 hướng đánh giá | Nhãn viết tay, không phải 216 mẫu độc lập; không có tỷ lệ thắng hoặc số trận |
| `app/data/duels.json`, `abilities.json`, `rhythm.json`, `champions.json` | 290 kèo viết tay, 144 tướng, cơ chế và nhịp độ | Hướng dẫn và dữ kiện dùng trong app, không phải mẫu trận độc lập |
| `app/data/builds.json`, `pools.json`, `items.json`, `runes.json`, `spells.json`, `parts.json`, `map.json`, `patches.json` | 207 tổ hợp tướng–đường; dữ kiện bổ trợ và lựa chọn viết tay | Không có phân phối trận hoặc hiệu quả theo món; ngoài phạm vi P0 hiện tại |
| `app/data/heroes.json` | 144 mã Tencent ghép tên tướng | Nguồn identity để chuẩn hóa; không chứa trận |
| `lab/exam/`, CSE `lab/bench.mjs`, `lab/trace.mjs` | Đề kiểm thử viết trước, benchmark nhãn 500 cặp / 108 phối hợp, cặp niêm phong cũ đã mở | Chỉ kiểm thử hồi quy; không suy diễn xác suất thắng |
| CSE dữ liệu League PC, ngoài Git | Roadmap ghi 447.301 trận công khai được nghiên cứu, 123.792 trận đủ 10 tướng đã dùng cho phân tích đội hình | PC chỉ là phương pháp hoặc bằng chứng ngoại suy, không gộp Wild Rift. Nguồn, giấy phép, mẫu và giới hạn ở mục CSE của roadmap; không tải lại |

Bản ghi trận đủ 10 tướng, vai trò, thứ tự cấm chọn, patch, rank, khu vực, thời gian thắng, biến cố mục tiêu và trang bị từng trận: **chưa có nguồn Wild Rift đủ quyền và đã xác minh**. Các tệp bảng trên không chứa những bản ghi đó. Dữ liệu cặp thiếu số trận không thể ước lượng sai số lấy mẫu. Không giả định các bản cập nhật ngày liên tiếp có mẫu độc lập.

## Source Atlas

| Nguồn (đã đọc trang/README hoặc tài liệu API) | Dữ liệu và phạm vi đã xác nhận | Quyền, chất lượng, kết luận |
|---|---|---|
| [Riot Developer Portal APIs](https://developer.riotgames.com/apis), [chính sách dev](https://developer.riotgames.com/policies/general), [Riot Wild Rift VI](https://wildrift.leagueoflegends.com/vi-vn/news/dev/dev-balance-framework-update/) | Danh mục API có match-v5 cho LoL PC, không thấy Wild Rift match endpoint. Riot Wild Rift cung cấp bản vá và công bố phương pháp cân bằng | Nguồn cơ chế chính thức; không suy đoán API trận từ endpoint PC; không cần key mới |
| Tencent CN: endpoint được sử dụng hiện hành tại `app/tools/update-meta.mjs` ([xem công cụ](../../app/tools/update-meta.mjs)), [định dạng/nguồn đã ghi nhận](https://github.com/TimLindeijer/wildrift-stats#data-source) | Rank 0–4, role 1–5, win/pick/ban rate và ngày snapshot, thiếu denominators; đã có trong app. Không gọi endpoint lại khi chưa xác minh điều khoản | Hữu ích cho **marginal meta**. Mã hiện hữu chạy tay; không nhân bản collector hay dùng mirror làm mẫu mới. Quyền tái phân phối bảng đầy đủ chưa xác minh |
| [掌上英雄联盟 (Tencent)](https://apps.apple.com/cn/app/%E6%8E%8C%E4%B8%8A%E8%8B%B1%E9%9B%84%E8%81%94%E7%9B%9F/id475666808) | App chính thức tra tướng và lịch sử cá nhân; bài đăng [TapTap](https://www.taptap.cn/moment/305821122945878837) từng mô tả bảng rank Diamond+ 5 đường | Không xác minh công cụ xuất công khai, không đăng nhập hay lấy dữ liệu của người khác. Lead cho Tencent, không phải pipeline |
| [WRstats – matchup](https://wrstats.app/en/champions/master-yi/jungle/matchups), [điều khoản 30/12/2026](https://wrstats.app/en/legal/terms) | 7.3i, Global, bộ lọc rank, bảng đối đầu cùng đường có tỷ lệ thắng và số trận; trang Yi đã đọc trực tiếp, không sao chép hàng | Lead ưu tiên nhất vì có denominators; chưa biết định nghĩa population/cửa sổ trận, nguồn mẫu và overlap. Điều khoản cấm thu thập tự động hàng loạt/tái xuất bản bảng; cần được cấp bản xuất được phép. Không lấy lịch sử/người chơi hay tự liên hệ |
| [wrmeta methodology](https://wrmeta.net/en/methodology/) | 7.3i, nhiều ngôn ngữ (한국어, 中文, VI, ID, TH, PT), CN, 5 rank × 5 vai trò, khoảng 142 tướng có kèo và đội ghép; tỷ lệ chứ không có đếm trận theo mô tả | Nguồn tự nói cấm thu thập tự động/tái phân phối tier data; chưa chứng minh nguồn cặp độc lập với Tencent. Chỉ tra từng cơ chế/lead, không nhập dữ liệu |
| [SeeMeta VI](https://seemeta.com/vi/wild-rift/counters), [EN](https://seemeta.com/en/wild-rift/counters) | Đọc trực tiếp bảng CN Diamond+ ngày 01/01/2027; tỷ lệ thắng theo kèo, chọn trước các cặp khó/dễ, không thấy số trận từng cặp. Đã dùng một phần cho nhãn cũ | Thiếu số trận và bị thiên lệch chọn cặp. Bản dịch cùng nguồn, không độc lập; không sao chép, quyền tái phân phối chưa rõ |
| [WildRiftFire Stats](https://www.wildriftfire.com/stats) | Trang 7.3i: tỷ lệ thắng/chọn/cấm theo rank, role, trend; nhà vận hành cho biết lấy từ CN | Mẫu số không công bố trên bảng đã đọc; cùng họ Tencent, không độc lập; không nhập nguyên bảng |
| [WildRiftMeta methodology](https://www.wildriftmeta.com/methodology/) | Catalog Riot 144 tướng, thống kê/bài hướng dẫn snapshot cộng đồng 26–28/12/2026 | Nguồn gốc trận và mẫu số không rõ; hướng dẫn, không dùng đánh giá thắng trận |
| [WR-META draft tool](https://www.wr-meta.com/matchup-prediction/) | Điểm tổng hợp meta + vai trò + khắc chế + phối hợp, không phải xác suất calibrated; có quota | Output của mô hình không phải kết quả trận; không chạy quota hay mua Pro |
| [wrstats.live](https://www.wrstats.live/) | Tỷ lệ theo rank/role cập nhật 02/01, ghi China API | Cùng họ Tencent; thiếu sample size; dùng tham chiếu, không xem là nguồn độc lập |
| [TimLindeijer/wildrift-stats](https://github.com/TimLindeijer/wildrift-stats), [README](https://github.com/TimLindeijer/wildrift-stats/blob/main/README.md) | GitHub API ghi cập nhật 02/01; snapshot mỗi ngày win/pick/ban, heroId, rank/role; README nói rõ không lấy matchup, synergy, duration, không có license | Hữu ích đối chiếu lịch sử và schema drift, nhưng không sao chép repo hay code, không chạy lịch từ upstream. Nguồn Tencent trùng với app |
| [ry2x/WildRift-Merged-Stats-Data](https://github.com/ry2x/WildRift-Merged-Stats-Data) | GitHub API cập nhật 02/01; code TypeScript chuyển CN per-rank/lane sang JSON, source trỏ Tencent; cây main không có CSV trận | Không có license trong metadata/cây main; schema tham khảo, không nhập PC/WR chung |
| [hkharrycheng/wild-rift-tools](https://github.com/hkharrycheng/wild-rift-tools) | GitHub API cập nhật 02/01; README ghi cơ sở Feishu có 2.842 dòng matchup; cây có ảnh màn hình và bảng dẫn từ dịch vụ bên ngoài | Không chứng minh export công khai, quyền hoặc phương pháp chọn trận. Không đọc ảnh/định danh, bỏ proxy/Feishu; không gọi worker của bên thứ ba |
| [robert-conner/WildRift-Match-Analysis](https://github.com/robert-conner/WildRift-Match-Analysis) | Cây main thực sự có `data/final_cleaned_df.csv` 32.124.472 bytes và model .sav; repo cập nhật 12/02/2024. README mô tả thu thập lịch sử người chơi và dùng thống kê cuối trận | **Lead dataset thật**, cũ/tính năng hậu trận có thể rò kết quả với bài toán cấm chọn. Không thấy license; chưa đọc CSV hoặc xác minh 10 tướng/patch/quyền của người chơi. Cần bản đã ẩn danh được cấp phép; không tải model pickle từ nguồn lạ |
| [changchiyou/WildRiftResearch](https://github.com/changchiyou/WildRiftResearch) | README ghi nguồn WILD STATS đã dừng; repo cập nhật 15/10/2025, nghiên cứu xếp hạng và MVP/SVP | Không thấy license hay export mới theo patch; chỉ phương pháp lịch sử |
| [PepeTapia/WildAI](https://github.com/PepeTapia/WildAI) | Nghiên cứu trích thống kê từ video thi đấu; repo cập nhật 20/02/2023, không cung cấp API trận | Không license trong metadata; không chạy code hoặc tải video/ảnh; phương pháp OCR không phải tập trận đã kiểm chứng cho draft |
| [PandaScore Wild Rift matches](https://developers.pandascore.co/reference/get_lol-wild-rift_matches) | Tài liệu có endpoint lịch và trận thi đấu, bearer token, response 200/401/403. Chưa truy cập dữ liệu thực tế; chưa xác nhận draft đủ 10 tướng | Lead esports, không phải ranked representative; chưa có token/quyền đã cấp. Không dùng dịch vụ có phí |
| [Liquipedia API](https://liquipedia.net/api), Wild Rift Wiki | API công bố dữ liệu esports; trang Wild Rift cụ thể không truy cập được trong lượt kiểm | Chưa xác minh game-level draft + quyền truy cập/redistribute; không tự lấy hàng loạt |
| [gptilt LoL esports datasets](https://github.com/gptilt/datasets) / [Hugging Face](https://huggingface.co/datasets/gptilt/lol-esports-matches) | LoL **PC** từ Leaguepedia, có game/patch/picks/ban/kết quả và CC BY-SA | Phương pháp xác thực; không phải Wild Rift. Không tải vì nghiên cứu PC trước đã có |
| [WildRiftAssist](https://universe.roboflow.com/wildriftassist/wild-rift-champs) | Dataset nhận diện ảnh tướng, ghi 188 ảnh / CC BY 4.0 | Không chứa outcome 5v5, không thích hợp cho CSE; không lấy hình |

Các lượt tìm riêng bằng EN, 中文 (giản thể/phồn thể), VI, KO, ID, TH, PT-BR và từ khóa dataset/esports trên GitHub/Kaggle/Zenodo/Figshare/Mendeley/Hugging Face chưa tìm được tập Wild Rift hiện hành có **cặp + mẫu số + patch + role + quyền nhập** khác WRstats. Trang phương pháp wrmeta bản [TH](https://wrmeta.net/th/methodology/), [ID](https://wrmeta.net/id/methodology/) và [PT-BR](https://wrmeta.net/pt-br/methodology/) đều ghi nguồn CN không có số trận; không phải nguồn của ba vùng. [Riftcamp](https://riftcamp.gg/ko/data/win-rate) có kết quả chỉ mục KO cũ nhưng trang trực tiếp không mở được, [RiftGG](https://www.riftgg.app/en/champions/teemo/cn-stats) cũng không mở được; không xác nhận dữ liệu hiện hành và quyền. WeGame, NGA, Bilibili và các kho học thuật vẫn là lead chưa xác minh export; không kết luận chúng không có dữ liệu. Các bài báo hướng dẫn hoặc bài đăng cộng đồng không trở thành ground truth. Không lấy thống kê từ nhiều bản dịch/mirror rồi cộng số trận.

### Nội dung hỏi quyền sử dụng (bản nháp, chưa gửi)

> We are building a non-commercial offline Wild Rift draft-analysis research tool. Is an anonymized, permitted aggregate export available for research, with pair type (opponents or teammates), both champions and roles, wins and games, patch, rank, region, queue, collection window, sampling method/population and whether samples overlap between exports? If available, what are permitted local analytical use, publication of aggregated findings, citation and redistribution terms? We do not need player IDs, screenshots, raw matches or private account information.

Ưu tiên WRstats qua kênh liên hệ công bố trong điều khoản; Tencent hoặc tác giả dataset lịch sử là lựa chọn bổ sung. Chỉ gửi nếu chủ dự án quyết định; không cần tài khoản hoặc chi phí mới.

## Công cụ nhập ngoại tuyến, không đụng app

`lab/research/acquire.mjs` nhận JSON array hoặc CSV và manifest JSON mô tả **một** mẫu đã được cấp quyền, không gọi mạng. Ba loại hàng aggregate: champion (tỷ lệ chọn/cấm/thắng), matchup (đối đầu), synergy (cùng đội). Không tự nhập raw match histories vì chưa có schema được cấp quyền; không giả lập một adapter nguồn thực tế. Đường dẫn file nguồn và snapshot nên ở thư mục làm việc **ngoài repo public**; chỉ commit code, fixture tổng hợp, số liệu chất lượng đủ quyền. Không tự ghi Core/meta, không đổi dựng app.

Ví dụ lấy lại tham chiếu sẵn có (không thu thập mới):
```sh
node lab/research/inventory.mjs
node lab/research/acquire.mjs --existing-meta
```
Kết quả baseline: 185 mục, 139 tướng, 0 mâu thuẫn, 0 lỗi, 0 mẫu đủ review kết quả thật; 5 fallback khác stratum loại ra. Không biến ngày bảng thành cửa sổ lấy mẫu và không cho patch phỏng đoán.

Ví dụ fixture **tổng hợp, không phải dữ liệu trận**:
```json
{"source":"fixture","origin":"fixture-origin","classification":"synthetic","permission":"synthetic","permissionEvidence":"Synthetic test only","game":"wild-rift","patch":"7.3i","region":"cn","rank":"master+","queue":"ranked","population":"synthetic","unit":"game","windowStart":"2026-12-01","windowEnd":"2026-12-02","retrievedAt":"2026-12-02","sourceUrl":null}
```
```csv
kind,champion,role,other,otherRole,games,wins,winRate
matchup,Master Yi,jungle,Rammus,jungle,100,40,0.4
matchup,Rammus,jungle,Master Yi,jungle,100,60,0.6
```

```sh
node lab/research/acquire.mjs /path/outside-repo/manifest.json /path/outside-repo/records.csv > /path/outside-repo/snapshot.json
node lab/research/acquire.mjs --compare /path/outside-repo/old.json /path/outside-repo/new.json
node --test lab/tests/data-acquisition.test.mjs
```

Format contract:
- Manifest: `source` (publisher/export ID), `origin` (canonical data origin, not a mirror), HTTPS `sourceUrl` không query/credential/fragment, `permission` = synthetic/authorized-local/licensed/reference-only/unknown, `permissionEvidence` (cite written authorization/license; không nhét nội dung định danh), `classification` = synthetic/observed/editorial, `game` = wild-rift/league-pc, `patch`, `region`, `rank`, `queue`, `population` (definition including inclusion criteria), `unit`=game, `windowStart`, `windowEnd`, `retrievedAt` (ISO UTC date). Missing stratum/window is null, not guessed. The operator checks rights; the importer cannot independently certify authorization.
- `kind,champion,role,other,otherRole,games,wins,winRate,pickRate,banRate`. Rate 0–1 (NOT %), counts integer; no wins inferred from rounded rates. Pick/ban only champion; pair fields required for matchup/synergy. Unknown fields reject so accidental player IDs are not retained. Names are canonical from app champions and Tencent ID list; optional third CLI file maps explicitly confirmed localized names to canonical names. Do not guess by fuzzy similarity. Role aliases include English/Vietnamese/Chinese/Korean.
- Matchup rows are provided from first champion's perspective. Canonical order puts alphabetically first champion first, complements wins on swapped opponents; a same-team pair preserves wins when swapped. This assumes two-sided, no-draw exact game outcomes. Export must provide this definition. Different roles are different keys. Duplicate rows collapse, conflicting variants are quarantined; no arbitrary pooling or overwrite. Errors/contradictions exit nonzero. Keep the raw inputs safely outside Git for diagnosis.
- SHA-256 covers canonical normalized content and provenance; input files get separate SHA-256 receipts. `--compare` checks snapshot digest before diff, refuses different game/origin/stratum and reports added/removed/changed, never merges. `compareCohorts` warns about same cohort/overlapping windows or unknown overlap, even if source labels differ; disjoint declared dates are not proof of match independence. A mirror must carry the same origin/population.
- `eligibleForReview` is only a **candidate row count**: observed WR, explicit local/license permission, complete stratum/window, exact denominator and wins, no row errors/conflicts. Not evidence of source reliability or independent samples. Synthetic, PC, editorial, rates without known counts and reference-only exports cannot qualify.

### Đánh giá độc lập trước khi mở nhãn

1. Xác nhận quyền sử dụng và provenance, population/sampling/denominator; tách WR/PC, ranked/esports, patch, role, rank, region và queue. Kiểm overlap theo source origin, match IDs nếu được cấp **ẩn danh**, ngày cửa sổ và nested rank. Không lấy bản snapshot rolling có chung trận làm independent test. Tập 111 và khối niêm phong cũ chỉ regression.
2. Trước khi xem outcomes, khóa danh sách đơn vị ghép canonical, seed, version code/data, metrics và tiêu chí nghiệm thu. `planSplit(unlabeledKeys, seed)` hỗ trợ split champion-level 60/20/20: cùng champion chỉ vào một fold; pair vượt fold bị loại. Chỉ nhận keys không nhãn; không xem kết quả final để chọn mô hình. Lưu SHA-256 phân vùng, kiểm phủ từng fold. Đối với đánh giá trên tướng quen, dùng holdout cặp và block theo trận/thời gian/nguồn phù hợp; không gọi champion split là test đủ lực nếu fold nhỏ.
3. Tập final phải là export chưa từng xem, khóa riêng; không lấy cùng cặp nghịch, hai chiều synergy, nhiều cặp từ cùng một game hoặc ngày/mirror overlap làm mẫu độc lập. Khi không có match ID, đánh dấu dependency còn chưa biết; không tự kết luận độc lập. Khi kiểm đủ quyền và data, đánh giá paired change, cluster bootstrap theo trận hoặc tướng phù hợp, stratification và sensitivity.
4. Power: `powerApprox(delta)` dùng xấp xỉ chuẩn cho hai nhóm Bernoulli độc lập cùng cỡ, p=0,5, hai phía alpha=0,05, power 80%. Ví dụ chênh lệch 0,3 điểm % cần khoảng **436.049 trận mỗi nhóm** trong thiết kế hai nhóm độc lập; đây không phải số cặp cần thu. Với design effect 2 là 872.098 mỗi nhóm. Việc đo chênh hiệu quả của hai mô hình trên cùng trận là paired test khác, cần variance và clustering thực đo; chưa có mẫu WR để tính lực thích hợp. Không áp dụng con số trên cho 800 cặp.
5. Chưa có export độc lập đạt chuẩn. Không chạy final, không công bố tăng điểm/độ chính xác thực chiến; fixture và existing-meta chỉ xác minh đường nhập.

### Cập nhật thủ công và hoàn tác

Khi patch ra, đọc Riot mới trước; xác nhận quyền nguồn và file thực tế, lưu snapshot cũ và input hash, chạy importer trên bản mới trong thư mục riêng, đối chiếu schema/coverage/conflict, so snapshot, xác định tướng/role bị đổi, rồi chạy bench/regression trên nhánh. Không gộp metadata không tương thích, không gộp cặp từ windows trùng nhau. Nếu nguồn sai hoặc schema drift, giữ snapshot cũ đã xác minh bằng SHA-256; không xóa dữ liệu lịch sử hay tự ghi đè app. Sửa meta production theo đường cập nhật sẵn có của app sau khi xác minh (không tạo collector hoặc scheduler thứ hai). Chỉ nâng mô hình CSE khi có bằng chứng phù hợp, không dựa trên công cụ nhập thành công.
