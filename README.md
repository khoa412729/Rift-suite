# Rift Suite

Trợ lý lúc cấm chọn cho Tốc Chiến: nên cấm hay chọn ai ở từng lượt, lên đồ gì, vào trận chơi thế nào.

**Dùng:** app tên là **Rift Strat Ω**. Tải `app/dist/rift-strat-omega.html` rồi mở bằng trình duyệt trên điện thoại hay máy tính. App chạy không cần mạng, không gửi gì ra ngoài.

| Bước | Có gì |
|---|---|
| Thiết lập | Đội chọn trước hay sau, lượt của bạn, vị trí, tướng dự định và các tướng thường dùng. Cho biết tới lượt mình thì đã thấy những ai |
| Cấm | Một tướng bạn nên cấm kèm lý do và hai tướng dự phòng, mức gây khó của từng tướng với tướng dự định, ghi lại lượt cấm của hai đội và ảnh hưởng của chúng |
| Chọn | Mười lượt chọn theo sáu vòng. Gợi ý tính lại sau mỗi lượt, theo lượt của bạn hoặc cả đội hình, kèm lý do. Đổi tướng, đổi vị trí và nhập trước lượt nào cũng được |
| Sẵn sàng | Nhiệm vụ của bạn trong trận và lý do; hai đội hình; trang bị, ngọc, phép và thứ tự nâng chiêu; kế hoạch gồm diễn biến, đối đầu, giao tranh có sơ đồ và so sánh; điều kiện thắng và thua; lời nhắc cuối để sao chép |
| Trong trận | Ghi thế trận, tướng mạnh nhất mỗi bên, ai đã bị hạ gục hoặc đang ở xa và món đã mua; app tính lại việc nên làm, món mua tiếp, có nên giao tranh hay lấy mục tiêu, và đánh ai trước |

Menu ở góc trên có phần cập nhật dữ liệu (dán patch notes của Riot hoặc bảng tỉ lệ thắng, thêm tướng và trang bị mới), sao lưu ra tệp, mở lại tệp và trận mới.

## Ba phần của suite

| Phần | Vai trò |
|---|---|
| [Core](core/README.md) | Đầu vào: dữ kiện của tướng, chiêu, trang bị, ngọc, phép |
| Lab (`lab/`, `app/src/lab.js`) | Tương tác: cho các dữ kiện tác động lên nhau để rút ra kết luận. Bộ đề chấm cả suite nằm trong `lab/exam/` |
| Strat (`app/`) | Đầu ra: file HTML người chơi mở trước trận |

Bộ đề (trước đây gọi là Yi Lab) đặt từng tướng vào nhiều trận, nhiều tình hình giữa trận khác nhau để đo xem cả suite có thích ứng không: `node lab/exam/run.mjs de`. Bộ đề có phần cho mọi lối chơi, phần trang bị và phần riêng của từng tướng đã làm xong theo thứ tự ABC.

Việc đang làm và thứ tự các chặng: [road map](docs/ROADMAP.md).

## Bản dùng với AI: Rift Strat AI

Cùng giao diện, mở trên claude.ai dưới dạng artifact riêng tư. Gõ tên, chọn trong lưới tất cả tướng hoặc gửi ảnh màn hình để nhập hai đội, Claude viết gợi ý chọn, cấm, trang bị và kế hoạch cho đúng trận đó, rồi trả lời câu hỏi thêm. Bản này cần mạng và dùng hạn mức Claude của người mở. Dựng bằng `node app/build.mjs --ai`. File offline ở trên không thay đổi.

## Khi game ra bản mới

Mở phần cập nhật dữ liệu trong menu, mở bài patch notes của Riot (tiếng Anh hay tiếng Việt), chọn tất cả, chép rồi dán vào. App đọc tướng nào, món nào mạnh lên hay yếu đi và những con số bị chỉnh, cho biết lời khuyên nào sẽ đổi, rồi chỉ tính vào gợi ý khi bạn bấm Áp dụng. Nên dán lần lượt từ bản cũ tới bản mới. Không cần đợi file app mới.

## Sửa mã và dữ liệu gốc

| Muốn | Làm |
|---|---|
| Sửa lời khuyên, đồ, khắc chế | sửa file trong `app/data/` |
| Đưa một bản patch notes vào Core và dữ liệu gốc | `node app/tools/read-patch.mjs LINK_BÀI_VIẾT` |
| Cập nhật tỉ lệ thắng gốc | `node app/tools/update-meta.mjs` |
| Dựng lại ảnh tướng, đồ, ngọc, phép | `python3 app/tools/update-icons.py THU_MUC_TAM` |
| Dựng lại file app | `node app/build.mjs` |
| Kiểm tra | `node --test core/tests/*.test.mjs lab/tests/*.test.mjs lab/exam/tests/*.test.mjs app/tests/*.test.mjs` và `node --test app/tests/ui.browser.mjs app/tests/ai.browser.mjs` (cần Playwright) |

Tỉ lệ thắng lấy từ bảng công khai của Tencent, máy chủ Trung Quốc, từ Cao Thủ trở lên. Ngày lấy số hiện ngay trong app.

Bảng khắc chế viết tay dựa trên cách hoạt động của từng chiêu; một phần được đối chiếu với tỉ lệ thắng đối đầu do [SeeMeta](https://seemeta.com/en/wild-rift/counters) công bố (máy chủ Trung Quốc, từ Kim Cương trở lên, tháng 12/2026).

[Bản thiết kế](docs/superpowers/specs/2026-12-25-four-page-design.md). Kiến thức của bản trước đã nằm trong `core/` và `lab/`; [bảng đối chiếu](docs/ROADMAP.md#ngoài-chặng-gom-bản-trước-vào-suite-xong-ngày-27122026) ghi rõ phần nào về đâu và phần nào bỏ. File gốc nằm ở nhánh `archive/before-strategist-only`.

Rift Suite là dự án của người hâm mộ, không được Riot Games xác nhận hay tài trợ. Tên và hình ảnh trong game thuộc Riot Games.
