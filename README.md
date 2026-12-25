# Rift Suite

Trợ lý lúc cấm chọn cho Tốc Chiến: nên cấm hay chọn ai ở từng lượt, lên đồ gì, vào trận chơi thế nào.

**Dùng:** tải `app/dist/rift-suite.html` rồi mở bằng trình duyệt trên điện thoại hay máy tính. App chạy không cần mạng, không gửi gì ra ngoài.

| Trang | Có gì |
|---|---|
| Chọn tướng | Ba bước: Thiết lập, Cấm, Chọn. Bước cấm nêu một tướng bạn nên cấm, kèm hai tướng dự phòng khi tướng đó đã bị cấm; tướng đồng đội và đội địch cấm chỉ cần ghi lại. Bước chọn nhập theo mười lượt. Lượt của bạn, của đồng đội hay của địch đều có gợi ý kèm lý do. Chốt tướng xong, phép và ngọc hiện ngay để đặt trong trò chơi. Có thể chuyển sang nhập tự do |
| Trước trận | Những điều cần nhớ khi vào trận, gom vào một màn: phép, ngọc, cách đấu với đối thủ cùng đường, việc cần làm khi giao tranh, tướng cần đề phòng hoặc cách điều chỉnh khi đội hình địch khắc chế lựa chọn của bạn, và hướng thắng |
| Trang bị | Ba bước: Thứ tự mua, Ngọc và chiêu, Tình huống. Có bộ theo trận, bộ khi lợi thế, bộ khi bất lợi, bộ mặc định và phương án khác; nêu rõ trang bị cần đổi khi gặp từng tướng địch. Tùy chỉnh được bộ trang bị |
| Kế hoạch | Năm bước: Giai đoạn, Đối thủ, Hai đội, Bản đồ, Thế trận. Gồm bốn mốc mạnh yếu khi đấu đường, việc cần làm từng giai đoạn, cách đối phó từng tướng địch bằng chiêu của bạn hoặc của đồng đội, tương quan từng đường, việc cần làm ở phút 1:30, 6, 11 và 19, hướng gank của rừng địch và chỗ cắm mắt |
| Dữ liệu | Mở từ bước Thiết lập trên điện thoại, nằm trên thanh trang ở màn rộng. Dán patch notes của Riot hoặc bảng tỉ lệ thắng, thêm tướng mới và trang bị mới, chọn tướng sở trường, sao lưu |

## Bốn phần của suite

| Phần | Vai trò |
|---|---|
| [Core](core/README.md) | Đầu vào: dữ kiện của tướng, chiêu, trang bị, ngọc, phép |
| Lab (`lab/`, `app/src/lab.js`) | Tương tác: cho các dữ kiện tác động lên nhau để rút ra kết luận |
| Strat (`app/`) | Đầu ra: file HTML người chơi mở trước trận |
| Yi Lab (`yi-lab/`) | Đặt Master Yi vào nhiều trận khác nhau để đo xem cả suite có thích ứng không: `node yi-lab/run.mjs` |

Việc đang làm và thứ tự các chặng: [road map](docs/ROADMAP.md).

## Bản dùng với AI

Cùng giao diện, mở trên claude.ai dưới dạng artifact riêng tư. Gõ tên, chọn trong lưới tất cả tướng hoặc gửi ảnh màn hình để nhập hai đội, Claude viết gợi ý chọn, cấm, trang bị và kế hoạch cho đúng trận đó, rồi trả lời câu hỏi thêm. Bản này cần mạng và dùng hạn mức Claude của người mở. Dựng bằng `node app/build.mjs --ai`. File offline ở trên không thay đổi.

## Khi game ra bản mới

Mở phần **Dữ liệu** ở bước Thiết lập, mở bài patch notes của Riot (tiếng Anh hay tiếng Việt), chọn tất cả, chép rồi dán vào. App tự đọc tướng nào, món nào mạnh lên hay yếu đi, cho xem lại rồi mới tính vào gợi ý. Không cần đợi file app mới.

## Sửa mã và dữ liệu gốc

| Muốn | Làm |
|---|---|
| Sửa lời khuyên, đồ, khắc chế | sửa file trong `app/data/` |
| Đưa một bản patch notes vào dữ liệu gốc | `node app/tools/read-patch.mjs LINK_BÀI_VIẾT` |
| Cập nhật tỉ lệ thắng gốc | `node app/tools/update-meta.mjs` |
| Dựng lại ảnh tướng, đồ, ngọc, phép | `python3 app/tools/update-icons.py THU_MUC_TAM` |
| Dựng lại file app | `node app/build.mjs` |
| Kiểm tra | `node --test core/tests/*.test.mjs lab/tests/*.test.mjs yi-lab/tests/*.test.mjs app/tests/*.test.mjs` và `node --test app/tests/ui.browser.mjs app/tests/ai.browser.mjs` (cần Playwright) |

Tỉ lệ thắng lấy từ bảng công khai của Tencent, máy chủ Trung Quốc, từ Cao Thủ trở lên. Ngày lấy số hiện ngay trong app.

Bảng khắc chế viết tay dựa trên cách hoạt động của từng chiêu; một phần được đối chiếu với tỉ lệ thắng đối đầu do [SeeMeta](https://seemeta.com/en/wild-rift/counters) công bố (máy chủ Trung Quốc, từ Kim Cương trở lên, tháng 12/2026).

[Bản thiết kế](docs/superpowers/specs/2026-12-25-four-page-design.md). Bản cũ của Core, Laboratory, Yi Lab và Strategist nằm ở nhánh `archive/before-strategist-only`.

Rift Suite là dự án của người hâm mộ, không được Riot Games xác nhận hay tài trợ. Tên và hình ảnh trong game thuộc Riot Games.
