# Rift Suite

Trợ lý lúc chọn tướng cho Tốc Chiến: nên cấm hay chọn ai, lên đồ gì, vào trận chơi thế nào.

**Dùng:** tải `app/dist/rift-suite.html` rồi mở bằng trình duyệt. App chạy không cần mạng, không gửi gì ra ngoài.

1. Chọn đường của bạn. App hiện ba tướng nên cấm.
2. Gõ tên tướng địch và đồng đội (gõ tắt như `mf`, `yi` cũng được). App hiện ba tướng nên chọn và lý do.
3. Thêm tướng tủ một lần ở màn đầu, app sẽ ưu tiên những tướng đó.
4. Chạm vào tướng bạn chọn. App hiện đồ, ngọc, phép và cách chơi cho đúng trận này.

## Sửa và cập nhật

| Muốn | Làm |
|---|---|
| Sửa lời khuyên, đồ, khắc chế | sửa file trong `app/data/` |
| Cập nhật tỉ lệ thắng | `node app/tools/update-meta.mjs` |
| Thêm ảnh tướng mới | `python3 app/tools/update-icons.py THU_MUC_TAM` |
| Dựng lại file app | `node app/build.mjs` |
| Kiểm tra | `node --test app/tests/*.test.mjs` và `node --test app/tests/ui.browser.mjs` (cần Playwright) |

Tỉ lệ thắng lấy từ bảng công khai của Tencent, máy chủ Trung Quốc, từ Cao Thủ trở lên. Ngày lấy số hiện ngay trong app.

[Bản thiết kế](docs/superpowers/specs/2026-12-24-rift-suite-design.md). Core, Laboratory, Yi Lab và app Strategist cũ nằm ở nhánh `archive/before-strategist-only`.

Rift Suite là dự án của người hâm mộ, không được Riot Games xác nhận hay tài trợ. Tên và hình ảnh trong game thuộc Riot Games.
