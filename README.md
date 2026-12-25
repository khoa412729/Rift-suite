# Rift Suite

Trợ lý lúc cấm chọn cho Tốc Chiến: nên cấm hay chọn ai ở từng lượt, lên đồ gì, vào trận chơi thế nào.

**Dùng:** tải `app/dist/rift-suite.html` rồi mở bằng trình duyệt trên điện thoại hay máy tính. App chạy không cần mạng, không gửi gì ra ngoài.

| Trang | Có gì |
|---|---|
| Chọn tướng | Nhập tướng bị cấm rồi nhập theo mười lượt. Lượt của bạn, của đồng đội hay của địch đều có gợi ý kèm lý do. Không thích theo lượt thì chuyển sang nhập tự do |
| Lên đồ | Đồ theo trận này, bộ gốc và kiểu khác; món nên đổi khi gặp đúng tướng địch nào; ngọc, phép, thứ tự nâng. Sửa được bộ đồ của mình |
| Kế hoạch | Đội thắng bằng cách nào, việc của bạn, năm giai đoạn, dè chừng ai, đường nào lợi, chơi quanh Rồng |
| Cập nhật | Dán patch notes của Riot hoặc bảng tỉ lệ thắng, thêm tướng mới, đồ mới, tướng tủ, sao lưu |

## Khi game ra bản mới

Vào trang **Cập nhật**, mở bài patch notes của Riot (tiếng Anh hay tiếng Việt), chọn tất cả, chép rồi dán vào. App tự đọc tướng nào, món nào mạnh lên hay yếu đi, cho xem lại rồi mới tính vào gợi ý. Không cần đợi file app mới.

## Sửa mã và dữ liệu gốc

| Muốn | Làm |
|---|---|
| Sửa lời khuyên, đồ, khắc chế | sửa file trong `app/data/` |
| Đưa một bản patch notes vào dữ liệu gốc | `node app/tools/read-patch.mjs LINK_BÀI_VIẾT` |
| Cập nhật tỉ lệ thắng gốc | `node app/tools/update-meta.mjs` |
| Dựng lại ảnh tướng, đồ, ngọc, phép | `python3 app/tools/update-icons.py THU_MUC_TAM` |
| Dựng lại file app | `node app/build.mjs` |
| Kiểm tra | `node --test app/tests/*.test.mjs` và `node --test app/tests/ui.browser.mjs` (cần Playwright) |

Tỉ lệ thắng lấy từ bảng công khai của Tencent, máy chủ Trung Quốc, từ Cao Thủ trở lên. Ngày lấy số hiện ngay trong app.

[Bản thiết kế](docs/superpowers/specs/2026-12-25-four-page-design.md). Core, Laboratory, Yi Lab và app Strategist cũ nằm ở nhánh `archive/before-strategist-only`.

Rift Suite là dự án của người hâm mộ, không được Riot Games xác nhận hay tài trợ. Tên và hình ảnh trong game thuộc Riot Games.
