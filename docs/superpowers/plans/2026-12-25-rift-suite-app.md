# Rift Suite app: kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Một file HTML mở lên là biết nên cấm/chọn ai, lên đồ gì, chơi thế nào.

**Architecture:** Dữ liệu là các file JSON sửa tay được. Ba phần tính toán (`pick`, `build`, `play`) là hàm thuần, không đụng tới trình duyệt. `build.mjs` gộp dữ liệu, mã, ảnh và phông chữ vào `app/dist/rift-suite.html`.

**Tech Stack:** JavaScript thường (ES module), `node --test`, Playwright cho kiểm tra màn hình. Không cài thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-24-rift-suite-design.md`. Chủ dự án duyệt ngày 25/12/2026 và bảo bắt đầu viết luôn; làm trong một phiên, không giao cho agent khác.

## Global Constraints

- Một file HTML, chạy không cần mạng, dưới 2 MB.
- Phần chọn tướng tối đa 70 chữ; phần đồ và cách chơi tối đa 140 chữ; mỗi dòng cách chơi tối đa 25 chữ.
- Rộng 360 px không phải kéo ngang. Nhập một tướng tối đa bốn lần chạm hoặc gõ.
- Mỗi gợi ý có lý do. Không có gì đáng nói thì bỏ, không viết cho đủ. Không bịa số.
- Tên đồ, ngọc, phép dùng tên tiếng Việt trong game. Chữ hiện ra là tiếng Việt tự nhiên.
- Không chép bảng của trang khác. Không đưa ảnh chụp hay nguyên văn chữ trong game lên Git.

## Kiểu dữ liệu dùng chung

- Đường: `baron | jungle | mid | dragon | support`.
- `draft = {lane, me, allies:{lane:name}, enemies:{lane:name}, bans:[name]}`; `allies` không chứa `me`.
- `data = {champions, builds, items, runes, spells, counters, synergies, meta}`.
- `lý do = {score:number, text:string, kind:string}`.

| File | Nội dung |
|---|---|
| `app/data/champions.json` | mỗi tướng: `alias, dmg(ad/ap/mix), tags[], role, early, fight, threat, lanes?` |
| `app/data/builds.json` | theo tướng, theo đường: `type, items[5], boots, runes[5], spells[2], skill, start`, có thể có `alt{when,...}` |
| `app/data/items.json` | theo tên tiếng Anh: `vn, for[], group?` |
| `app/data/runes.json`, `spells.json` | tên Việt, nhánh và hàng |
| `app/data/counters.json`, `synergies.json` | `[{by,vs,power,why}]`, `[{a,b,power,why}]` |
| `app/data/meta.json` | `date, source, tier, lanes{lane:{name:[win,pick,ban]}}` |

## Việc

- [x] **1. Dữ liệu.** Sáu bảng, `tools/update-meta.mjs`, `tests/data.test.mjs`: đủ 144 tướng; tướng nào cũng có đường, `threat`, `fight`, `early` và bộ đồ cho mọi đường có trong bảng tỉ lệ thắng; tên đồ/ngọc/phép đều tra được; không trùng nhóm mua chung; ngọc đúng luật 1 chính + 3 cùng nhánh khác hàng + 1 nhánh khác; câu nói về chiêu khớp với nhãn kỹ năng ở nhánh lưu trữ.
- [x] **2. Chọn và cấm.** `src/pick.js`: `scorePick(data,draft,name,{metaWeight}) → {name,score,reasons}`, `suggestPicks(data,draft) → {picks[3],avoid|null}`, `suggestBans(data,draft) → [3]`, `assignLanes(data,names,fixed) → {lane:name}`. Kiểm tra: các ca xếp hạng của 42 mẫu, đội thiếu người đỡ đòn, tướng đã bị cấm không hiện lại.
- [x] **3. Lên đồ.** `src/build.js`: `makeBuild(data,draft) → {items[6],runes,spells,skill,start,why,swap}`. Tối đa ba món đổi so với bộ gốc. Kiểm tra: ca lên đồ của 42 mẫu và 1.000 đội hình ngẫu nhiên không ra bộ đồ sai luật.
- [x] **4. Cách chơi.** `src/play.js`: `makePlay(data,draft) → {early,watch,fight,goal}`, dòng nào không có gì thì `null`. Kiểm tra: tối đa 25 chữ, không nói điều chưa biết khi đội hình còn thiếu.
- [x] **5. Giao diện và đóng gói.** `src/ui.js`, `src/style.css`, `src/index.html`, `build.mjs`. Kiểm tra bằng Chromium ở 360, 390 và 1180 px: gõ tên, đổi ô, đánh dấu bị cấm, chọn tướng, làm trận mới, mở lại còn nhớ.
- [x] **6. Thay app cũ.** Đối chiếu đủ 42 mẫu, quy trình kiểm tra mới trên GitHub, xóa `strategy/`, `migration/`, `docs/audit/` và quy trình cũ, đóng PR #4 và #6, cập nhật README, AGENTS và PR #5. Trong 42 mẫu, B05 và H08 kiểm tra nút khóa lối lên đồ; app mới không có nút này nên bỏ hai mẫu đó.

## Review Focus

- Gõ có dấu, gõ hoa, gõ tắt (`mf`, `yi`, `lee`, `kha`) → vẫn ra đúng tướng. (Việc 5)
- Tướng chọn đi đường lạ, không có số liệu → vẫn khuyên được, ghi "chưa đủ số liệu" thay vì số 0. (Việc 2)
- Nhập cùng một tướng hai lần, hoặc tướng đã bị cấm → không nhân đôi, tướng chuyển sang ô mới. (Việc 5)
- Chỉ nhập một tướng → không phán về cả đội. (Việc 2, 4)
- Dữ liệu đã lưu trên máy bị hỏng hoặc của bản cũ → mở trận mới, không trắng màn. (Việc 5)
