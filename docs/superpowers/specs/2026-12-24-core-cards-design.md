# Dựng lại Core theo kiểu thẻ

Ngày 24/12/2026. **Trạng thái: chờ chủ dự án duyệt.** Chưa sửa gì trong Core.

## Vì sao làm lại

Core sinh ra để giữ thông tin Tốc Chiến đúng và mới, cho Strategist dùng. Hiện nó chưa làm được việc đó:

- Lệnh tra chung (`owner_documentary`) trả về trống cho 160/175 món trang bị, dù số có trong Core ở file khác.
- Ba món Riot đổi ở 7.3i vẫn mang số cũ: Quyền Trượng Bão Tố, Ngọn Đuốc Thánh Quang, Lời Thề Hiệp Sĩ.
- Gần 110.000 tổ hợp trang bị, ngọc, phép được gắn nhãn nhưng chưa chốt được kết quả nào.
- Bảng nghiệm thu báo xong cả những mảng chưa xong.
- Strategist chưa đọc gì từ Core.

Phần tốt là số liệu gốc: ảnh chụp trong game đã đọc, 727 ghi chú kỹ năng, 108 ảnh bản đồ, lịch sử cập nhật tới 7.3i. Bản dựng lại lấy hết phần này.

## Chủ dự án đã quyết

- Dựng lại Core theo kiểu thẻ, thôi xét từng tổ hợp.
- Bỏ Lab và Yi Lab. Bộ này còn Core và Strategist.
- Ảnh chụp trong game là nguồn đúng nhất cho phiên bản lúc chụp. Riot đổi sau đó thì theo Riot.
- Tướng với tướng: vẫn hoãn. Thử trong game: vẫn hoãn.

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| Làm tiếp kiểu cũ | Không phải chuyển gì | Còn rất nhiều tổ hợp phải gắn nhãn, mà vẫn khó tra và dễ cũ |
| **Dựng lại từ dữ liệu đang có (đã chọn)** | Dễ tra, dễ cập nhật, giữ được số đã đọc | Không còn bảng xét đủ từng tổ hợp |
| Xóa sạch, làm từ đầu | Gọn nhất | Phải đọc lại hơn 1.800 ảnh |

## Core mới trông ra sao

Mỗi thứ trong game có một thẻ, mỗi thẻ là một file riêng trong `core/cards/`:

| Loại thẻ | Số lượng | Phải có |
|---|---|---|
| Tướng | 144 | Chỉ số gốc, tầm đánh, từng chiêu (tác dụng, số theo cấp, hồi chiêu, tiêu hao), các chiêu phối hợp với nhau thế nào |
| Trang bị | 177 | Giá, chỉ số, công thức ghép, hiệu ứng, điều kiện, món không mua chung được |
| Ngọc | 52 | Nhóm, tác dụng, số, điều kiện |
| Phép bổ trợ | 9 | Tác dụng, hồi chiêu |
| Bản đồ | khoảng 37 và một bảng mốc thời gian | Lúc xuất hiện, hồi lại, thưởng, tác dụng, thay đổi theo thời gian |
| Vàng và kinh nghiệm | 1 | Lính, quái rừng, mạng, trụ, mốc lên cấp |
| Luật chung | khoảng 40 | Mỗi luật viết một lần: xuyên giáp, giảm hồi máu, hiệu ứng đòn đánh, chí mạng... |

Ví dụ khi tra:

```
Quyền Trượng Bão Tố (Stormsurge) · đúng tới 7.3i
Giá 2.900 · 90 sức mạnh phép thuật · 15 xuyên kháng phép · 6% tốc chạy
Gây sát thương bằng 25% máu tối đa của tướng địch trong 2,5 giây:
  +25% tốc chạy trong 2,5 giây; 2 giây sau gây thêm 125 + 10% SMPT (phép)
  Mục tiêu chết sớm: nổ ngay ra xung quanh và cho 25 vàng · hồi 25 giây
Nguồn: ảnh chụp 10–11/12; giá theo Riot 7.3i (trước đó 2.800)

Baron Nashor · đúng tới 7.3i
Bùa 120 giây: tăng công, phép, giáp, kháng phép; biến về 3 giây; lính gần đó mạnh lên
Chưa biết: bùa tăng bao nhiêu
Nguồn: ảnh chụp 10/12
```

### Tương tác

- Mỗi hiệu ứng có nhãn nó **gây ra** gì và **ăn theo** gì. Ghép nhãn với luật chung là ra phần lớn tương tác, không phải liệt kê từng cặp.
- Chỉ ghi riêng một cặp khi nó **làm đổi con số, trái luật chung, hoặc không mua chung được**. Các ghi chú cũ đạt điều này được chuyển sang; ghi chú chỉ là câu hỏi thì bỏ.
- Trang bị, ngọc, phép với bản đồ và với 143 tướng cũng theo cách này.

### Luật về số liệu

- Số nào cũng ghi nguồn và phiên bản. Bản mới nhất thắng; cùng phiên bản thì ảnh chụp hơn Riot, Riot hơn cộng đồng.
- Thiếu thì tìm ở nguồn Riot và cộng đồng đã được phép dùng. Tìm không ra thì ghi "chưa biết" và đã tìm ở đâu, không đoán.
- Nguồn vênh nhau thì ghi cả hai. Năm chỗ vênh ở ảnh bản đồ giữ nguyên như vậy.
- Chỉ tính bản đồ 5v5 thường, không lấy số của ARAM hay Đấu Trường.
- Repo công khai, nên thẻ viết bằng lời của mình. Không đưa ảnh hay nguyên văn mô tả trong game lên.

### Khi có bản cập nhật

1. Ghi thay đổi của Riot vào lịch sử.
2. Sửa đúng những thẻ bị đổi.
3. Chạy kiểm tra. Thẻ nào chưa khớp với thay đổi mới nhất thì **báo lỗi**, nên không thể sót như ba món vừa rồi.

### Ba lệnh

- `python -m tools.card "Bão Tố"`: tra một thẻ, gõ tên Việt hay Anh đều được.
- `python -m tools.check_cards`: kiểm tra toàn bộ và in bảng còn thiếu gì.
- `python -m tools.export_cards`: gom thành một file cho Strategist.

## Thế nào là xong

Bảng nghiệm thu mới đếm từ danh sách trong bản thiết kế này, không đếm từ những gì đã làm. Core chỉ xong khi:

1. Đủ thẻ như bảng trên, mỗi mục bắt buộc có số hoặc ghi rõ "chưa biết". Số mục "chưa biết" luôn in kèm chữ "xong".
2. Mọi thẻ khớp phiên bản mới nhất.
3. Mọi con số đọc từ ảnh đều có trên thẻ, hoặc nằm trong danh sách bỏ kèm lý do.
4. Tra bằng tên Việt và tên Anh đều ra đúng thẻ.
5. File gom có đủ mọi thông tin game mà Strategist đang dùng. Có bài kiểm tra tự động cho việc này.
6. Mỗi chặng soi lại ít nhất 20 thẻ bằng mắt với ảnh gốc; loại nào chưa tới 20 thẻ thì soi hết. Chặng tướng soi 30 tướng.

## Thứ tự làm

Mỗi chặng dùng được ngay, và xóa phần cũ mà nó thay thế.

1. **Dọn Lab và Yi Lab.** Cất nguyên trạng repo vào nhánh `archive/before-core-cards`, chuyển hai file dữ liệu gốc Core còn cần từ `laboratory/core/` sang Core, ghi vào Core những kiến thức về Master Yi mà Core chưa có, rồi bỏ hai thư mục cùng các lượt kiểm tra tự động và công cụ Core chỉ phục vụ chúng.
2. **Khung và 177 món trang bị**, gồm cả ba món đang sai số.
3. **Ngọc, phép, luật chung, các cặp đặc biệt.**
4. **Bản đồ, vàng, kinh nghiệm.**
5. **144 tướng**, gồm phần chiêu phối hợp với nhau và tìm tầm đánh còn thiếu của 140 tướng.
6. **File gom cho Strategist**, xóa nốt phần cũ, rút gọn tài liệu.

## Cái gì bị bỏ

- `laboratory/` và `yi-lab/`: công cụ mô phỏng, mô hình Master Yi.
- Các bảng tổ hợp trong `core/knowledge/`, sổ theo dõi `management/backlog.json`, cùng công cụ và bài kiểm tra chỉ phục vụ chúng.
- `PROJECT_STATUS.md` và `ROADMAP.md` thay bằng một trang ngắn. Các luật cũ trong `AGENTS.md` trái với bản này được sửa theo.

Tất cả vẫn nằm trong nhánh lưu trữ và lịch sử Git. Không xóa nhánh nào đang có.

## Không làm trong đợt này

- Không sửa Strategist. Nối Strategist vào Core là việc riêng, có thiết kế riêng, làm sau khi Core xong.
- Không gộp vào `main`. Việc này hỏi riêng.
- Không làm công cụ mô phỏng thay cho Lab.

## Tôi tự quyết, bạn xem có gì không ổn

- Mỗi thẻ một file, để bản cập nhật chỉ đụng đúng file cần sửa.
- Lịch sử thay đổi giữ ở chỗ riêng, thẻ chỉ mang số hiện tại và lần đổi gần nhất.
- Hệ số sát thương của chiêu nằm trong lời mô tả. Trước định tách riêng cho Lab tính; bỏ Lab rồi thì chưa cần.
- 10 câu hỏi về thứ tự tính sát thương ghi "chưa biết" và không chặn việc xong Core, vì không có mô phỏng nào cần tới.
- Dọn Lab và Yi Lab trước tiên, vì hiện mỗi lần sửa Core đều phải cập nhật Yi Lab theo.
