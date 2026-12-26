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

**Yi Lab: Strat đạt 42/42 câu sau chặng 4, giữ nguyên sau chặng 5.** Lúc đầu là 22/41, sau chặng 1 là 37/41, sau chặng 2 là 41/42. Kỳ vọng được viết trước khi viết phần Lab trả lời chúng; câu thứ 42 được thêm ở chặng 2 khi đọc lại bộ trang bị lúc thua thế và thấy sai.

| Phần | Lúc đầu | Sau chặng 1 | Sau chặng 2 | Sau chặng 4 | Nhận xét |
|---|---|---|---|---|---|
| Trang bị | 7/8 | 7/8 | 9/9 | 9/9 | Món đổi và thứ tự mua do Lab chọn, kèm tên tướng gây ra |
| Ngọc và phép | 3/5 | 3/5 | 5/5 | 5/5 | Chỉ đổi khi địch có nhiều khống chế mạnh |
| Đi đường, kể cả sai đường | 6/12 | 12/12 | 12/12 | 12/12 | Nêu đúng chiêu chặn đòn đánh: W của Shen, W của Nasus, E của Malphite |
| Đi rừng gặp rừng dị | 4/7 | 7/7 | 7/7 | 7/7 | Gặp Jax, Rammus, Shen thì nói rõ tránh vì chiêu nào |
| Giao tranh | 1/7 | 7/7 | 7/7 | 7/7 | Nêu chiêu phải chờ, mục tiêu và lý do; địch không có khống chế thì khuyên vào ngay |
| Chọn tướng | 1/2 | 1/2 | 1/2 | 2/2 | Địch không có khống chế cứng thì Yi nằm trong gợi ý |

**Độ thích ứng: giữ một tướng, đổi cả chín người còn lại, 300 trận, mỗi dòng một đường cố định.** Con số là tỉ lệ trận ra đúng phương án hay gặp nhất; càng thấp càng thích ứng. Từ chặng 3, phép đo đọc đúng chữ đang hiện ở bước Sẵn sàng. Số trong bảng đo lại sau chặng 5.

| Tướng | Trang bị | Ngọc | Phép | Đầu trận | Giao tranh | Hướng thắng |
|---|---|---|---|---|---|---|
| Master Yi, rừng | 31% | 99% | 100% | 31% | 13% | 26% |
| Master Yi, Baron | 36% | 99% | 84% | 27% | 13% | 23% |
| Rammus, rừng | 61% | 100% | 100% | 13% | 39% | 24% |
| Darius, Baron | 58% | 97% | 100% | 15% | **86%** | 19% |
| Ahri, giữa | 70% | 100% | 100% | 20% | 43% | 25% |
| Jinx, Rồng | 76% | 82% | 89% | 19% | 38% | 23% |
| Leona, hỗ trợ | 47% | 85% | 69% | 10% | **76%** | 29% |

Nguyên nhân của cột giao tranh: ngoài Yi, 143 tướng còn lại vẫn dùng câu viết tay, mỗi tướng một câu cho mọi trận. Phần còn lại của bước Sẵn sàng dựa vào 859 nhãn gán tay và 144 dòng chấm nhịp độ bằng tay; bước Cấm và Chọn thì không.

**Core** đã đủ 144 tướng, 116 trang bị, 34 ngọc, 9 phép, theo bản 7.3i. Còn thiếu: 188 chiêu mới có tầm ước lượng, tỉ lệ thắng của sáu tướng (Bard, Diana, Gragas, Nilah, Singed, Zoe), mức tăng sức mạnh của từng loại Rồng.

**Lab** đã đưa vào app phần cách đánh (`lab/fight.js`) và phần trang bị, ngọc, phép (`lab/gear.js`), cả hai chỉ dùng cho Yi; phần cấm và chọn (`lab/meet.js`, `role.js`, `team.js`, `pair.js`) dùng cho cả 144 tướng. Từ ngày 26/12/2026 có thêm `lab/clear.js`: tính vòng dọn rừng đầu để biết tướng nào phải lấy Bùa Xanh trước, nên kế hoạch đổi theo bên chọn. Bản thử trước chặng 2 cho thấy nên tính theo cách nào:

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

### 3. Giao diện theo Ω (xong ngày 26/12/2026)
Lấy nguyên giao diện của Rift Strat Ω: khung, thanh đầu, màu và bố cục từng màn của bốn bước Thiết lập, Cấm, Chọn, Sẵn sàng. Phần tính toán bên dưới là của Core, Lab và Strat; nhãn viết tay của Ω không lấy. Toàn bộ chữ là tiếng Việt theo bản dịch chính thức của Riot, chiêu gọi là chiêu 1, chiêu 2, chiêu 3 và chiêu cuối. Vẫn là một file chạy không cần mạng.
**Xong khi:** các bài kiểm tra màn hình đạt ở mọi cỡ màn đã định, nhiệm vụ đọc được ngay khi mở bước Sẵn sàng ở 393×727, Yi Lab không tụt.
**Kết quả:** 40 bài kiểm tra màn hình của bản offline và 16 bài của bản AI đều đạt; Yi Lab vẫn 41/42 và nay chấm trên đúng chữ người chơi thấy.

**Lộ ra khi chấm trên màn hình thật, đã sửa:**
- Tướng của mình gặp đội khắc thì màn hình chỉ nêu rủi ro, không nói cách điều chỉnh. Nay khối thắng thua và lời nhắc cuối nêu cả hai.
- Yi đi rừng mở đầu bằng một câu giống nhau ở 61% số trận. Nay lộ trình của trận đứng trước, câu chung bị bỏ.

**Bỏ, và lý do:**
- Hai mức ưu tiên của tướng thường dùng và nút chỉ gợi ý trong nhóm này: Ω chỉ có một danh sách; tướng thường dùng vẫn được đánh dấu và cộng ưu tiên trong gợi ý.
- Chế độ nhập tự do: lượt nào cũng mở ra ghi trước được nên không cần chế độ riêng.
- Từ Ω không lấy: chẩn đoán đội hình, đổi thế trận sang kế hoạch thứ hai, mô tả trang bị và chiêu, danh sách luật kiểm tra, quy trình phân tích. Những phần đó dựa vào nhãn viết tay, lặp lại màn hình, hoặc chỉ giải thích máy tính ra sao.

### 4. Mười tướng, cấm và chọn (xong ngày 26/12/2026)
Lab tính diễn biến giao tranh của hai đội: ai mở, ai bảo vệ ai, đội nào mạnh lúc nào, vì sao. Cấm và chọn dùng chính kết quả đó, cộng tỉ lệ thắng thật. Nhãn gán tay và bảng nhịp độ ở phần này được bỏ từng nhóm một, chỉ khi kết quả của Lab khớp số liệu thật ít nhất bằng bản chấm tay.
**Xong khi:** chọn tướng 2/2 trong Yi Lab; so với khắc chế đã biết không kém bảng chấm tay; phần cấm chọn không còn đọc nhãn gán tay.
**Kết quả:** chọn tướng 2/2, Yi Lab 42/42, không câu nào hỏng thêm. Trên cùng bộ đề, Lab đều hơn bản chấm tay:

| Bộ đề | Bản chấm tay | Lab |
|---|---|---|
| 500 cặp khắc chế đã biết: xếp đúng thứ hạng | 0,661 | 0,680 |
| 500 cặp khắc chế đã biết: đúng bên có lợi | 0,683 | 0,714 |
| 111 cặp để riêng, không dùng khi khớp trọng số: thứ hạng | 0,643 | 0,654 |
| 111 cặp để riêng: đúng bên có lợi | 0,622 | 0,676 |
| 216 cặp phối hợp đã biết: thứ hạng | 0,712 | 0,741 |

(0,5 là đoán bừa, 1 là đúng hết.)

**Cách tính:** Lab cho chiêu của hai tướng gặp nhau (chiêu nào chặn, ngắt, né, giữ chân được chiêu nào; loại sát thương có hợp giáp của địch không) rồi so với khi gặp một đội bình thường. Vai của tướng là thứ hạng so với mọi tướng khác, tính từ chiêu và trang bị thường dùng, không phải nhãn. Cặp nào đã có trong bảng khắc chế hoặc phối hợp thì bảng đó được ưu tiên, Lab không nói lại.

**Nhãn cũ lộ ra là sai hoặc thiếu:** Diana được ghi là tướng mở giao tranh dù chiêu cuối chỉ làm chậm; Shen, Poppy, Seraphine, Volibear, Urgot mở giao tranh được mà không có nhãn. Năm chiêu trong Core cũng được sửa: chiêu tăng tốc đánh của Lulu, Yuumi, Nidalee là cho đồng đội; chiêu 1 của Vi chỉ trúng một tướng; chiêu cuối của Kalista.

**Nhãn còn lại ở bước Chọn:** đúng một, "mạnh về cuối trận", dùng cho câu "Yếu đầu trận, chọn sớm dễ gặp bất lợi". Dữ kiện chiêu không cho biết tướng cần bao nhiêu trang bị, cũng chưa có tỉ lệ thắng theo thời gian để đối chiếu.

**Bỏ, và lý do:** ba lý do chọn dựa vào nhãn sớm hay muộn khi gặp đội lệch hẳn ("có đủ thời gian để phát triển", "mạnh đầu trận", "gây áp lực sớm"): Lab chưa trả lời được nên không nói.

**Chỗ còn yếu:** bảng khắc chế và bảng phối hợp dùng để chấm phần lớn do chính dự án viết, cùng một người với bộ nhãn cũ. Chưa có tỉ lệ thắng đối đầu của đủ các cặp, nên điểm trên chỉ cho thấy Lab không kém bản cũ, chưa cho thấy Lab đúng tới đâu trong trận thật.

### 5. Tự theo bản cập nhật (xong ngày 26/12/2026)
Dán patch notes thì dữ kiện trong Core đổi, Lab tính lại, và app cho biết lời khuyên nào đổi theo.
**Xong khi:** đưa một bản patch cũ vào thì chỉ những tướng và món bị chỉnh có lời khuyên thay đổi.
**Kết quả:** chỉnh thử ba tướng và một món thì mọi kết luận về các tướng không liên quan giữ nguyên từng con số (`lab/tests/yard.test.mjs`). Ngay khi dán, bảng cập nhật nêu lời khuyên nào sắp đổi: thứ hạng tướng của bạn, nhóm gợi ý, lượt cấm, kèo khó.

**Cách làm:** patch notes ghi "số cũ → số mới", nên app tìm đúng số cũ đó trong Core rồi thay, không cần biết tên chiêu. Hai chiêu cùng khớp như nhau thì bỏ qua: thiếu một thay đổi đỡ hại hơn đổi nhầm chiêu. Mức "trận bình thường" mà Lab đem ra so luôn tính từ Core trước khi chỉnh, nhờ vậy tướng không bị chỉnh không đổi theo.

**Thử trên patch notes thật:** đưa Core về trước 7.3a rồi đọc lần lượt bảy bản 7.3a, b, d, f, g, h, i. App đổi được 140 trên 232 dòng, và Core dựng lại khớp với Core hiện tại, trừ bốn chỗ lệch do làm tròn và một dòng không phân biệt được (Tryndamere có hai chiêu cùng hồi 12 giây). Phần lớn dòng còn lại là thứ Core không ghi: tốc độ bay của chiêu, sát thương lên lính và quái, nộ, hồi máu mỗi giây. Những dòng đó vẫn được tính vào việc tướng mạnh lên hay yếu đi.

Trọng số của Lab được khớp lại sau khi sửa Core, không kém chặng 4: 500 cặp khắc chế đạt 0,681 và 0,720; 111 cặp để riêng đạt 0,656 và 0,676.

**Lộ ra và đã sửa:**
- Tầm đánh của Tristana và Kayle trong Core còn là số trước bản 7.3h và 7.3i.
- Gợi ý cấm không để ý bản cập nhật, dù một tướng vừa được tăng mạnh. Nay tướng đó được cộng thêm và lý do hiện ngay ở bước Cấm.
- Mức độ khó của kèo vẫn giữ kết quả cũ sau khi áp dụng bản mới.

**Chỗ còn yếu:** tỉ lệ thắng không tự đổi theo patch notes, nên mức cộng trừ cho tướng vừa bị chỉnh là ước lượng, và hết tác dụng khi dán bảng tỉ lệ thắng mới hơn. Nên dán các bản theo thứ tự ra; dán thiếu một bản ở giữa thì những số chỉ có ở bản đó không khớp và bị bỏ qua. Câu giao tranh viết sẵn của 143 tướng không đọc số nên không đổi theo bản cập nhật.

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
