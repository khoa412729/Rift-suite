# Rift Suite: thiết kế lại từ đầu

Ngày 24/12/2026. Bản này thay toàn bộ kế hoạch Core trước đó. **Chờ chủ dự án duyệt.**

## Để làm gì

Lúc chọn tướng Tốc Chiến, mở app lên và trong 30–60 giây biết được ba điều:

1. Nên chọn hay cấm ai.
2. Trận này lên đồ, ngọc, phép gì.
3. Vào trận chơi thế nào, coi chừng cái gì.

Quy tắc giữ cho app gọn: **thông tin nào không làm thay đổi lời khuyên thì không đưa vào.**

## Màn hình

Chỉ có một màn. Phía trên là hai đội, phía dưới là câu trả lời, tự đổi theo từng bước. Không có tab.

```
 Baron [Rừng] Giữa  Rồng  Hỗ trợ     ← đường của bạn, app nhớ cho lần sau
 Địch      [ ][ ][Yasuo][Jinx][Leona]
 Đội mình  [ ][Bạn][Orianna][Ezreal][ ]
 [ Gõ tên tướng          Thêm vào: Địch ]
 ─────────────────────────────────────
 Nên chọn
 Rammus   Yasuo và Jinx đều đánh thường. Đội chưa có người đỡ đòn.   54,3%
 ...
```

| Lúc nào | Phần dưới hiện gì |
|---|---|
| Chưa nhập ai | **Nên cấm**: 3 tướng, mỗi tướng một lý do |
| Đã nhập ít nhất một tướng, bạn chưa chọn | **Nên chọn**: 3 tướng, mỗi tướng một lý do. Thêm một tướng nên tránh nếu có lý do rõ |
| Bạn đã chọn | **Lên đồ** (6 món, vì sao, đổi khi nào, ngọc, phép, thứ tự nâng) và **Cách chơi** (đúng 4 dòng: Đầu trận, Coi chừng, Giao tranh, Mục tiêu) |

- Nhập bao nhiêu thì khuyên bấy nhiêu, không bắt nhập đủ 10 tướng. Thêm mỗi tướng là gợi ý đổi ngay.
- Gõ không dấu, gõ tắt đều ra. Chạm một cái để thêm. App tự đoán đường đi của từng tướng; đoán sai thì kéo sang ô khác.
- Chạm vào một ô rồi gõ thì thêm đúng vào ô đó. Chạm tướng đã nhập để xóa hoặc đổi. Có nút làm trận mới.
- Tướng bị cấm: giữ vào tướng trong danh sách gợi ý và chọn "Đã bị cấm", app gợi ý tướng khác thay vào.
- Tên đồ và ngọc dùng đúng tên tiếng Việt trong game.
- Điện thoại: một cột. Màn rộng: đội hình bên trái, lời khuyên bên phải.

## Các cách làm đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| A. Sửa tiếp app cũ | Có sẵn, chạy được | Gần 500 KB mã, trang cách chơi dài gần 900 chữ, câu chữ do nhiều lớp quy tắc ghép lại nên cắt chỗ này lòi chỗ kia |
| **B. Viết app mới, chuyển phần kiến thức còn tốt sang** | Gọn, dễ sửa, viết đúng cho ba câu hỏi trên | Phải viết lại phần tính gợi ý và giao diện |
| C. Không làm app, mỗi trận chụp màn hình hỏi Claude | Không phải viết gì | Chậm, cần mạng, mỗi lần trả lời một kiểu |

Chọn **B**. App cũ để yên cho tới khi app mới thay được.

## App nghĩ thế nào

**Chọn tướng.** Điểm của mỗi tướng cộng từ: tỉ lệ thắng ở đường đó (tướng ít người chơi thì kéo về gần 50%), khắc chế với tướng địch (đối đầu trực tiếp nặng hơn), thứ đội đang thiếu (người đỡ đòn, mở giao tranh, sát thương vật lý hay phép, khống chế, bảo vệ), và độ hợp với đồng đội. Mỗi khoản cộng trừ đi kèm một câu lý do; câu hiện ra là câu của khoản nặng nhất. Nhờ vậy lý do luôn khớp với cách tính.

**Cấm tướng.** Ưu tiên tướng vừa thắng nhiều vừa hay gặp. Nếu bạn đã báo tướng định chơi thì ưu tiên tướng khắc chế tướng đó.

**Lên đồ.** Mỗi tướng có một bộ đồ gốc cho từng đường. Tùy đội địch, app đổi tối đa ba món, món nào đổi cũng nói vì sao: địch nghiêng vật lý hay phép, hồi máu nhiều, có khiên, nhiều tướng trâu, nhiều khống chế. Không bao giờ ra hai món game cấm mua cùng nhau.

**Cách chơi.** Bốn dòng, mỗi dòng tối đa 25 chữ, chọn từ: lối chơi của tướng bạn, mối nguy lớn nhất bên địch, mục tiêu dễ hạ nhất, và điều đội bạn làm tốt nhất. Chưa có gì đáng nói thì bỏ dòng đó, không viết cho đủ.

## Dữ liệu cần giữ

Sáu bảng nhỏ, mỗi loại một file, đọc và sửa bằng tay được:

| Bảng | Nội dung | Lấy từ đâu |
|---|---|---|
| Tướng (144) | Tên gọi, đường đi, loại sát thương, điểm mạnh yếu, câu "cách chơi", câu "coi chừng khi gặp" | Bảng của app cũ, đối chiếu với 727 ghi chú kỹ năng ở nhánh lưu trữ |
| Bộ đồ gốc | Đồ, ngọc, phép, thứ tự nâng theo tướng và đường | App cũ, rà lại theo bản 7.3i |
| Đồ và ngọc | Tên Việt, dùng để làm gì, nhóm không mua chung | Ảnh trong game của chủ dự án |
| Khắc chế | Ai khắc ai, vì sao, chơi thế nào | App cũ |
| Hợp nhau | Cặp tướng hợp nhau, vì sao | App cũ |
| Tỉ lệ thắng | Thắng, chọn, cấm theo đường, kèm ngày | Trang thống kê chính thức của Tencent, nhóm Cao Thủ trở lên |

Không giữ: bảng sát thương, giá đồ, công thức, điểm kinh nghiệm, danh mục tổ hợp.

**Cập nhật tỉ lệ thắng.** Chạy một lệnh, tải một lần, thường là sau mỗi bản cập nhật game. Không đặt lịch tải tự động vì trang nguồn chưa nói rõ có cho phép hay không. App luôn ghi ngày của số liệu và báo khi đã quá 30 ngày. Số này là của máy chủ Trung Quốc, có thể khác máy chủ Việt Nam.

**Các trang hướng dẫn khác** (WildRiftFire và tương tự) chỉ dùng để đối chiếu xem bộ đồ của mình có lạc hậu không. Không chép bảng của họ.

## Dạng app

- Một file HTML, mở là chạy, không cần mạng, dưới 2 MB kể cả ảnh tướng.
- Mã thường, không dùng framework. Bốn phần tách nhau: chọn tướng, lên đồ, cách chơi, giao diện. Ba phần đầu là hàm thuần nên kiểm tra được mà không cần mở trình duyệt.
- Thư mục mới `app/` gồm `data/`, `src/`, `tests/` và lệnh dựng ra `app/dist/rift-suite.html`.
- Ảnh tướng lấy từ bộ ảnh Riot phát cho cộng đồng, có ghi rõ đây là dự án của người hâm mộ. Tướng chỉ có ở Tốc Chiến mà bộ ảnh đó thiếu thì hiện chữ cái đầu.
- Nhớ đường của bạn và trận đang nhập ngay trên máy, không gửi đi đâu.

## Bỏ hẳn so với app cũ

Draft theo từng lượt kiểu S-draft và phần tính trước hai lượt, tab Dữ liệu, xuất và nhập save, so sánh hai kiểu lên đồ, phần chỉnh đồ khi thọt/ngang/xanh, danh sách "lưu ý cơ chế", nút sao chép bản tóm tắt.

## Thế nào là xong

- Đủ 144 tướng, tướng nào cũng có bộ đồ, ngọc, phép, thứ tự nâng và câu "coi chừng khi gặp" cho đường chính.
- 42 đội hình mẫu của app cũ (24 cộng 18) đều cho gợi ý hợp lý, kể cả ba ca app cũ đang sai: Galio, Braum, Kog'Maw. Mẫu nào đổi đáp án thì ghi rõ vì sao.
- Thử 1.000 đội hình ngẫu nhiên: không lỗi, không có gợi ý thiếu lý do, không có bộ đồ mua không được.
- Phần chọn tướng không quá 70 chữ, phần đồ và cách chơi không quá 140 chữ. Không phải kéo ngang ở màn rộng 360 px.
- Nhập một tướng tốn nhiều nhất bốn lần chạm hoặc gõ.

Những điều này chứng minh app chạy đúng và khuyên có lý. Chúng không chứng minh app làm tăng tỉ lệ thắng.

## Thứ tự làm

1. **Dữ liệu.** Dựng sáu bảng, lấy tỉ lệ thắng mới, thêm Rek'Sai, sửa các tướng đổi từ 7.3g tới 7.3i.
2. **Chọn và cấm tướng.** Xong bước này đã dùng được.
3. **Lên đồ và cách chơi.**
4. **Thay app cũ.** So với 42 mẫu, rồi xóa `strategy/`, `migration/`, `docs/audit/`, các quy trình kiểm tra cũ, và đóng PR #4, #6. Nhánh lưu trữ `archive/before-strategist-only` vẫn giữ trọn mọi thứ của nhánh này trước khi dọn.

Đưa app lên một địa chỉ web để điện thoại luôn mở bản mới nhất là việc riêng, hỏi lại chủ dự án sau bước 3. Gộp vào `main` cũng vậy.

## Phần để người làm tự quyết

Trọng số của từng khoản điểm (chỉnh theo 42 mẫu), cách nén ảnh, tên biến và cách chia file nhỏ, màu sắc chi tiết quanh bản vẽ đã gửi.

## Giả định đang dùng

- App mở trên điện thoại hoặc trên máy tính để cạnh máy đang chơi. Cả hai kiểu đều dùng được.
- Không nghiêng về đường nào; năm đường làm ngang nhau.
