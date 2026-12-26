# Road map Rift Suite

Lập ngày 25/12/2026, sau khi mở lại đủ bốn phần. Đây là bản kế hoạch duy nhất còn hiệu lực. Xong chặng nào thì cập nhật ngay tại đây, không lập thêm file trạng thái.

## Đích

Một file HTML chạy offline. Trong 30–60 giây trước trận, người chơi nhận được lời khuyên đúng cho trận đó: đội hình, cấm chọn, đối thủ, kế hoạch. Giao diện đi theo bốn bước của Rift Strat Ω: Thiết lập, Cấm, Chọn, Sẵn sàng. Kết luận do Lab tính ra, không dựa vào nhãn gán tay.

## Bốn phần

| Phần | Vai trò | Không được làm |
|---|---|---|
| **Core** (`core/`) | Đầu vào: dữ kiện của tướng, chiêu, trang bị, ngọc, phép, bản đồ, tỉ lệ thắng | Kết luận, chấm điểm, gán nhãn |
| **Lab** (`lab/`) | Tương tác: cho các dữ kiện tác động lên nhau rồi rút ra kết luận kèm nguyên nhân | Tự thêm dữ kiện, viết câu cho người chơi |
| **Strat** (`app/`) | Đầu ra: hiện kết luận của Lab đúng lúc, đúng chỗ, bằng câu ngắn | Tự nghĩ ra lời khuyên |
| **Yi Lab** (`yi-lab/`) | Thước đo: đặt Master Yi vào nhiều trận khác nhau, xem cả suite có thích ứng không | Có mô hình riêng |

Yi hợp làm chuột thí nghiệm vì lời khuyên cho Yi phải đổi rất mạnh theo trận: sợ khống chế, sống nhờ đòn đánh, đi được nhiều đường, gặp Jax, Rammus hay Teemo thì phải chơi khác hẳn.

## Vì sao lần trước lệch hướng

- **Mỗi phần thành một sản phẩm riêng.** Strat cũ ghi rõ là không nạp phần tính toán của Laboratory, nên Lab tính gì cũng không tới tay người chơi.
- **Làm xong Core rồi mới được làm phần khác.** Core thì không bao giờ hết việc.
- **Giấy tờ lấn việc thật.** Lúc cất kho có khoảng 15,8 MB tài liệu và hồ sơ kiểm định, so với 2,9 MB mã.
- **Chờ bằng chứng trong game mới công nhận.** Bằng chứng không có, nên mọi thứ dừng ở mức "bị chặn".

## Đang ở đâu

**Yi Lab: Strat đạt 41/42 câu sau chặng 2.** Lúc đầu là 22/41, sau chặng 1 là 37/41. Kỳ vọng được viết trước khi viết phần Lab trả lời chúng; câu thứ 42 được thêm ở chặng 2 khi đọc lại bộ trang bị lúc thua thế và thấy sai.

| Phần | Lúc đầu | Sau chặng 1 | Sau chặng 2 | Nhận xét |
|---|---|---|---|---|
| Trang bị | 7/8 | 7/8 | 9/9 | Món đổi và thứ tự mua do Lab chọn, kèm tên tướng gây ra |
| Ngọc và phép | 3/5 | 3/5 | 5/5 | Chỉ đổi khi địch có nhiều khống chế mạnh |
| Đi đường, kể cả sai đường | 6/12 | 12/12 | 12/12 | Nêu đúng chiêu chặn đòn đánh: W của Shen, W của Nasus, E của Malphite |
| Đi rừng gặp rừng dị | 4/7 | 7/7 | 7/7 | Gặp Jax, Rammus, Shen thì nói rõ tránh vì chiêu nào |
| Giao tranh | 1/7 | 7/7 | 7/7 | Nêu chiêu phải chờ, mục tiêu và lý do; địch không có khống chế thì khuyên vào ngay |
| Chọn tướng | 1/2 | 1/2 | 1/2 | Đội địch thuận lợi cho Yi mà không gợi ý Yi: chặng 4 |

**Độ thích ứng: giữ một tướng, đổi cả chín người còn lại, 300 trận, mỗi dòng một đường cố định.** Con số là tỉ lệ trận ra đúng phương án hay gặp nhất; càng thấp càng thích ứng.

| Tướng | Trang bị | Ngọc | Phép | Đầu trận | Giao tranh | Hướng thắng |
|---|---|---|---|---|---|---|
| Master Yi, rừng | 31% (trước là 44%) | 99% | 100% | 40% | 14% (trước là 97%) | 10% |
| Master Yi, Baron | 36% | 99% | 84% | 20% | 13% | 10% |
| Rammus, rừng | 61% | 100% | 100% | 13% | **95%** | 6% |
| Darius, Baron | 58% | 97% | 100% | 14% | **98%** | 13% |
| Ahri, giữa | 70% | 100% | 100% | 14% | 51% | 6% |
| Jinx, Rồng | 76% | 82% | 89% | 22% | 52% | 8% |
| Leona, hỗ trợ | 47% | 85% | 69% | 20% | **90%** | 13% |

Nguyên nhân của cột giao tranh: ngoài Yi, 143 tướng còn lại vẫn dùng câu viết tay, mỗi tướng một câu cho mọi trận. Phần còn lại dựa vào 859 nhãn gán tay và 144 dòng chấm nhịp độ bằng tay.

**Core** đã đủ 144 tướng, 116 trang bị, 34 ngọc, 9 phép, theo bản 7.3i. Còn thiếu: 188 chiêu mới có tầm ước lượng, tỉ lệ thắng của sáu tướng (Bard, Diana, Gragas, Nilah, Singed, Zoe), mức tăng sức mạnh của từng loại Rồng.

**Lab** đã đưa vào app phần cách đánh (`lab/fight.js`) và phần trang bị, ngọc, phép (`lab/gear.js`), cả hai chỉ dùng cho Yi. Bản thử trước chặng 2 cho thấy nên tính theo cách nào:

- Hỏi "ai thắng khi đấu tay đôi" thì chỉ đúng khoảng 54–58% trên 500 cặp khắc chế đã biết. Chưa đủ tin.
- Hỏi "trong trận này món nào đáng giá hơn bình thường" thì tốt hơn nhiều. Trên 25 phép so sánh, thử ở bốn mức giả định: loại sát thương đúng 10/10 ở cả bốn mức; khống chế 5–6/6; địch đỡ đòn 2–4/4; hồi máu chỉ 2/5. Đáp án của 25 phép này là kiến thức phổ thông, nhưng được viết sau khi đã xem một phần kết quả, nên chỉ coi là dấu hiệu tốt, chưa phải bằng chứng.

Kết luận: Lab phải **so trận này với trận bình thường** thay vì đoán ai thắng. Ở chỗ đã có số liệu thật (tỉ lệ thắng, khắc chế đã đối chiếu) thì số liệu được ưu tiên hơn phép tính.

## Các chặng

Chặng nào cũng phải làm app đổi thấy được. Chặng sau chỉ bắt đầu khi chặng trước đạt mốc. File HTML chỉ gửi cho chủ dự án khi xong hết các chặng (quyết định ngày 25/12/2026); bản trong repo vẫn được dựng lại ở mỗi chặng để kiểm thử.

### 0. Mở lại suite (xong ngày 25/12/2026)
Core và Yi Lab có mã và kiểm thử thật, Lab đọc được toàn bộ Core. App chưa đổi.

### 1. Yi đánh thế nào (xong ngày 25/12/2026)
Lab đọc chiêu của mười tướng và trả lời bốn câu: chiêu nào của địch chặn được mình, phải chờ chiêu nào, vào đánh ai trước, đồng đội nào giữ mạng cho mình. Câu giao tranh viết sẵn của Yi bị thay hẳn.
**Xong khi:** giao tranh 7/7, đi đường từ 11/12, đi rừng 7/7; câu giao tranh lặp lại không quá 35% số trận.
**Kết quả:** 7/7, 12/12, 7/7; câu lặp nhiều nhất chiếm 16% số trận khi đi rừng. Kiểm thử giữ mức 35% ở cả năm đường.
Làm trước vì đây là chỗ Strat yếu nhất, và chỉ cần dữ kiện chiêu, không cần mô phỏng chính xác.

### 2. Yi lên gì (xong ngày 25/12/2026)
Lab tính giá trị của từng trang bị, ngọc, phép trong trận này so với trận bình thường, kèm tên tướng địch gây ra thay đổi. Sửa phần hồi máu đang yếu.
**Xong khi:** trang bị 8/8, ngọc và phép 5/5; 25 phép so sánh đúng từ 23; không câu nào đang đạt bị hỏng.
**Kết quả:** trang bị 9/9, ngọc và phép 5/5, 25/25 phép so sánh, không câu nào hỏng thêm.
**Cách chọn:** ba món đầu là bộ lõi của lối chơi, chỉ đổi thứ tự chứ không thay. Các món còn lại chỉ lấy từ danh sách người chơi Yi hay mua thêm (`pool` trong `builds.json`). Mỗi trận đổi tối đa ba món, và chỉ đổi khi chênh lệch lớn hơn mức vẫn dao động giữa các trận bình thường. Tên tướng nêu ra là tướng mà khi thay bằng người khác thì món đó mất giá trị.
**Chỗ còn yếu:** các con số giả định trong phép tính là ước lượng. Đổi từng con số một, thử 12 lần, thì 25 phép so sánh vẫn đúng cả; đề của Yi hỏng một câu ở ba lần (Kiên Cường hai lần, Gươm Suy Vong sớm một lần). Đáp án của 25 phép này đã biết trước khi viết phép tính, nên đây là dấu hiệu tốt chứ chưa phải bằng chứng.

### 3. Giao diện theo Ω (xong ngày 25/12/2026)
Bốn bước Thiết lập, Cấm, Chọn, Sẵn sàng trong cùng một file offline, theo bản Ω mới nhất. Lấy từ Ω: một nhiệm vụ rõ ràng kèm lý do, gợi ý chỉ dựa trên những gì đã lộ ở lượt của mình, thứ tự chọn, nhóm tướng sở trường, khu thử tình huống. Phần suy luận dựa vào nhãn của Ω không lấy.
**Xong khi:** các bài kiểm tra màn hình hiện có vẫn đạt, màn Sẵn sàng đọc hết trong một màn 393×727.
**Kết quả:** đo trên 260 đội hình ngẫu nhiên, nhiệm vụ và cả bốn phần tóm tắt đều nằm gọn trong một màn 393×727. Các bài kiểm tra màn hình cũ được viết lại cho khung mới, giữ nguyên điều phải đạt, và thêm bài cho menu, thanh che nội dung, dãy lượt, lưới tướng, khu thử.
**Có thêm:**
- Đầu màn Sẵn sàng là một nhiệm vụ kèm lý do, ví dụ "Bảo vệ Nilah: Ekko chuyên áp sát, Nilah là nguồn sát thương chính". Với Yi, nhiệm vụ lấy từ Lab.
- Dãy mười lượt ở Thiết lập và câu cho biết tới lượt mình thì đã thấy những ai, địch còn mấy lượt để đáp trả.
- Một lưới ảnh tướng dùng chung cho lượt chọn, lượt cấm, tướng dự định và nhóm tướng của mình.
- Khu thử ở Kế hoạch, phần Thế trận: chọn tướng địch đang vượt trội thì có cách đối phó và món mua tiếp cho riêng tướng đó.

**Bỏ, và lý do:**
- Thanh trang dưới cùng ở lúc cấm chọn: bốn bước phía trên đã thay chỗ, phía dưới dành cho nút sang bước sau.
- Số lượng tướng ghi trên thanh bước: đã thấy trên bảng hai đội và trên nút của từng bên cấm.
- Hộp chọn dạng danh sách cho tướng dự định và nhóm tướng: lưới ảnh nhanh hơn. Nhóm tướng chuyển từ trang dữ liệu về Thiết lập.
- Từ Ω không lấy: bảng khắc chế, bảng meta, tác động của lượt cấm, danh sách luật kiểm tra, quy trình phân tích, lời chú thích cách tính và tiêu đề tiếng Anh. Những phần đó không đổi lời khuyên nào, hoặc chỉ giải thích máy tính ra sao.

**Lỗi cũ lộ ra khi làm:** loại một trang bị khỏi dữ liệu thì bộ trang bị lúc lợi thế và bất lợi bị hỏng. Đã sửa, và có bài kiểm tra bỏ lần lượt từng trang bị.

### 4. Mười tướng, cấm và chọn (tiếp theo)
Lab tính diễn biến giao tranh của hai đội: ai mở, ai bảo vệ ai, đội nào mạnh lúc nào, vì sao. Cấm và chọn dùng chính kết quả đó, cộng tỉ lệ thắng thật. Nhãn gán tay và bảng nhịp độ ở phần này được bỏ từng nhóm một, chỉ khi kết quả của Lab khớp số liệu thật ít nhất bằng bản chấm tay.
**Xong khi:** chọn tướng 2/2 trong Yi Lab; so với khắc chế đã biết không kém bảng chấm tay; phần cấm chọn không còn đọc nhãn gán tay.

### 5. Tự theo bản cập nhật
Dán patch notes thì dữ kiện trong Core đổi, Lab tính lại, và app cho biết lời khuyên nào đổi theo.
**Xong khi:** đưa một bản patch cũ vào thì chỉ những tướng và món bị chỉnh có lời khuyên thay đổi.

## Luật giữ hướng

1. Chặng nào cũng phải tới được màn hình của Strat. Không làm Core hay Lab chỉ để cho đủ.
2. Core chỉ thêm dữ kiện khi Lab cần để trả lời một câu hỏi cụ thể.
3. Kỳ vọng viết trước, mã viết sau. Điểm Yi Lab chỉ được tăng; kiểm thử chặn việc tụt lại.
4. Luật cũ chỉ bị thay khi Lab trả lời cùng bộ đề đó tốt ít nhất bằng.
5. Lab không chắc thì nói ít đi, không đoán.
6. Không thêm cổng duyệt, sổ trạng thái hay bản kế hoạch thứ hai.

## Tạm không làm

Mở rộng cách chơi và trang bị do Lab tính từ Yi sang các tướng khác (chủ dự án quyết định bỏ qua ngày 25/12/2026): tướng khác vẫn dùng câu giao tranh viết sẵn và luật đổi trang bị cũ, và nhãn gán tay phục vụ những câu đó được giữ lại.

Mô phỏng từng mili giây, bảng sát thương cho người chơi xem, liệt kê mọi tổ hợp trang bị, kiểm chứng trong game theo lịch, tính năng mới cho bản dùng với AI. Bản AI vẫn được dựng và kiểm thử ở mỗi chặng.

## Rủi ro đã biết

- **Kỳ vọng của Yi Lab do Claude viết** từ dữ kiện chiêu, chưa có người chơi Yi xem lại. Đề sai thì suite sẽ học sai.
- **Chưa kiểm chứng trong game.** Lab chỉ được tin ở mức so sánh, không phải con số tuyệt đối.
- **Bộ trang bị gốc và danh sách mua thêm của Yi** dựa trên lối chơi phổ biến, chưa đối chiếu hết với tỉ lệ thắng thật.
- **Core cũ đi theo từng bản patch** cho tới khi xong chặng 5.
