# Bảng điều hành — Core-first (09/12/2026)

**Ưu tiên: Core.** Strategist tạm đủ chức năng chính; đóng băng mở rộng, chỉ sửa lỗi và truy vết nhu cầu. [Roadmap C0–C6](ROADMAP.md), [backlog RC](../management/backlog.json). Checkpoint `69f48a386450ca5e41d1a5dd08ec94d9f57a4ab6`; Strategy, Laboratory, Yi Lab CI 48211279058 / 48211279053 / 48211279087 success. Core cần CI riêng khi thực thi; không suy từ CI consumer.

C0 READY, C1–C4 theo nhóm đủ điều kiện, C5–C6 theo đầu ra. Kế hoạch chưa thực thi C0. 20 RC giữ nguyên: 8 done, 8 in_progress, 3 blocked, 1 open. RC-002/003 chặn sao chép/quyền bên thứ ba, không chặn read-in-place; RC-018 hoãn vì không có client. Không đổi dữ liệu/pin/scoring/quyền/gate. Đo bằng đầu vào quyết định/mô hình có thể trả lời với provenance/phạm vi rõ. 458 bản ghi, 715 slot và 62 slot có công thức là số kiểm kê đã lưu, chưa tái đo.

## C0/C1/C2 first execution (2026-12-09)

Candidate: roster 715 nominal slots / 143 champions, 199 existing capability rows, 188 matched identities (185 exact + 3 explicit aliases), 11 unresolved composite/variant names. 103 distinct demanded slots; 101 lack an ability effect.rule reference in Core. Before/after nominal slots with any reference 61→74; ability effect.rule references 0→13. Ledger 458→471; 13 original factual rules from seven Riot champion pages, patch/region/mode unknown or unspecified. All 7.3g exact Ranked Global counts remain zero. C0 strategy dependency slice executed by host; C0 Lab/Yi exact field mapping and broader C1/C2 remain open. [Receipt](../knowledge/consumer_demand.json), [projector](../tools/consumer_demand.py). Reuse Fundamentals v3.2 protocol pinned at 580a10c6f1b6162387ef985ec81a6ae68c4a2ca5; no new runtime. Previous planning CI Core 48215985709 success; candidate CI pending. No R2/scoring/gate changes, no release.

C0 cross-consumer continuation: Lab existing 128 formula-linked nominal slots, 66 local-only; 66 without exact Core damage.formula reference. Item/rune catalogs 175/52 joined by exact names; existing partial models 60/23. Yi metadata 720 slots, 715 name/slot matches, 5 outside pinned roster, 0 identity mismatch; 60 source seeds and 146 questions; 20 shared Strategist+Yi mechanism-rule gaps. These are research dependencies, not new simulations or outcomes. First CI failed one stale fixed-date negative fixture (run 48217474023); repaired to relative future date without altering validator. New native CI pending.

C0 scoped acceptance: tested 478afa7cf9a793907b43135a87f49d55c30350d7, Core CI 48217870389, 131/131 tests, all 21 steps, verified artifact 16243389655 (23 files, 471 records) and exact rollback. Stale future-date fixture repaired. C1/C2 next substantive batch adds 8 reference records, including four shared slots (Amumu P, Brand P, Leona P, Twitch P), related Amumu E/Leona E, and separate dated Twitch P/Q rules from 7.3. No current-patch carry-forward. Ledger 471→479; common Strategist/Yi missing qualitative rule references 20→16; total ability-rule identities 20. All 11 unresolved capability rows have explicit candidate parent association for 8 labels; no forced single-slot join, all remain semantically unresolved. New candidate CI pending; historical accepted receipt preserved inside consumer_demand. No protected input or runtime changes.

Final Core evidence: candidate ecc6be0ffd885d20f9621c38809e66f46e4a4612, Core CI 48218384347 success, 133/133 tests, all 21 steps. Verified both outer Actions ZIP and inner deterministic 23-file reference bundle (479 records), per-file manifest/CRC, protected path hashes and exact rollback to planning tree. Current receipt records consumer workflow statuses observed at acceptance. Corrected prior receipt's historical inventory readback to exact 478afa7 (previous in-memory object alias), no ledger changes. C0 scoped demand projection accepted; C1/C2 partial. 21 additional factual records, 20 distinct nominal ability rule identities, 16 shared Strat/Yi gaps remain; no 7.3g Ranked exact admission. Evidence-only commit after tested tree. Release BLOCKED.

C2/C3 continuation candidate: 14 bounded publisher reference rules (4 shared ability identities, 7 items, 3 runes); ledger 479→493; shared rule gaps 16→12; item/rune partial-model reference queues 60→53 and 23→20. Patch 7.3/7.3g and undated claims stay distinct. C4 formula queue remains 66; C1 unresolved labels remain 11. Native CI pending; no production admission. Owner grants broad internal development authority; third-party rights, empirical evidence and release gates unchanged.

C2/C3 accepted technically at 82ab5e8: Core CI 48223177989, 134 tests, all 21 steps; inner bundle digest logged by CI, outer digest from GitHub artifact metadata (not independently downloaded). First CI had three derived inventory drifts, repaired without weakening checks. Yi Lab passed; Strategy/Laboratory were pending at readback. C4 candidate adds 12 historical 7.3 typed parameters across five Laboratory-demanded slots; ledger 493→505. Four announced damage-component parameter sets and one base-only partial set. The 66 full formula-reference gaps remain; no current patch assumption, no canonical admission. New native CI pending.

---

## Lịch sử trạng thái (giữ nguyên)

# Bảng điều hành — Research I (30/11/2026)
- 458 bản ghi, 252 thay đổi, 242 trường/12 nhóm. Bổ sung 7.3a/b/d, tướng và trang bị. Hwei tách QQ/QW/WW/WE/EE; không áp một thông số cho toàn bộ kỹ năng.
- Kiểm kê 7.3g vẫn 119 bản ghi, 0 đúng Ranked Global; 3 nhóm mâu thuẫn tham chiếu chưa giải quyết; 0 thực nghiệm. 19 nguồn, chưa nhập R2; 3 blocker giữ nguyên.
- H: 96/96 PASS ở 96c635e01990fa042f04f650db65fe7567b4f5a4, run 46448121785; I: 100/100 PASS, run 46461109328; lịch sử 107/107 PASS, run 46461276671. Main và 3 repo phụ thuộc giữ nguyên, phát hành BLOCKED.

- Thêm chuỗi 8 ngày công bố, 246 chuỗi thông số, 6 cặp chuyển tiếp, 0 cặp khác giá trị, 3 cặp có bản vá xen giữa; chỉ so sánh thông báo, không chứng minh dữ liệu hiện hành.

- Bộ đọc/truy vấn đánh dấu tranh chấp, không tự chọn giá trị. Kiểm kê từ vựng: 214/242 trường có ít nhất một bản ghi ở bất kỳ patch, 67/242 ở 7.3g; không phải độ phủ gameplay. Batch K: 112/112 PASS, run 46461538072.

- Owner cho phép thao tác R2 ngày 30/11. Cả hai repo private. Ghi quyền owner riêng; internal read-in-place đã mở, RC-004 không phụ thuộc nhập raw. RC-002/003 vẫn chặn sao chép/redistribution bên thứ ba, không chặn kiểm kê nội bộ. RC-019 hoàn thành kiểm tra nội bộ. Đọc lại hai blob gốc: 715 slot partial, 710 not-integrated, 5 partial-event; 144 bộ stats/abilities, 175 item, 52 rune. Không suy ra gameplay. 119/119 PASS, run 46467419724.

- Owner thống nhất Single Source of Truth + Versioned Offline Snapshots. Lab pilot develop/core-snapshot-pilot đã thay literal FOUNDATION bằng R2 + delta tương thích; 10 projection/7 policy assertions, hai HTML SHA-256 khớp hoàn toàn ở e003f6eb7394d3ea06a632794c8c4cf75803fa3c, run 46469601706. Full candidate gate đã được kích hoạt ở 145d6fd2bbdbd1886d45054ab9a6f68c50735e2d, chưa xác nhận. Main và pin giữ nguyên. Core ghi hợp đồng chuyển đổi, chưa chuyển quyền dữ liệu hoặc phát hành.
