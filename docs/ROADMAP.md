# Road map Rift Suite

Lập ngày 25/12/2026, sau khi mở lại đủ bốn phần. Đây là bản kế hoạch duy nhất còn hiệu lực. Xong chặng nào thì cập nhật ngay tại đây, không lập thêm file trạng thái.

## Đích

Một file HTML chạy offline. Trong 30–60 giây trước trận, người chơi nhận được lời khuyên đúng cho trận đó: đội hình, cấm chọn, đối thủ, kế hoạch. Giao diện đi theo bốn bước của Rift Strat Ω: Thiết lập, Cấm, Chọn, Sẵn sàng; sau đó là bước Trong trận. Kết luận do Lab tính ra, không dựa vào nhãn gán tay.

## Ba phần

| Phần | Vai trò | Không được làm |
|---|---|---|
| **Core** (`core/`) | Đầu vào: dữ kiện của tướng, chiêu, trang bị, ngọc, phép, bản đồ, tỉ lệ thắng | Kết luận, chấm điểm, gán nhãn |
| **Lab** (`lab/`) | Tương tác: cho các dữ kiện tác động lên nhau rồi rút ra kết luận kèm nguyên nhân. Bộ đề (`lab/exam/`) đặt nhiều tướng vào nhiều trận khác nhau, xem cả suite có thích ứng không | Tự thêm dữ kiện, viết câu cho người chơi. Bộ đề không lấy kết luận của Lab làm đáp án |
| **Strat** (`app/`) | Đầu ra: hiện kết luận của Lab đúng lúc, đúng chỗ, bằng câu ngắn | Tự nghĩ ra lời khuyên |

Bộ đề trước đây là phần thứ tư, tên Yi Lab, ở thư mục `yi-lab/`. Ngày 01/01/2027 chủ dự án quyết định gộp vào Lab; đề, đáp án và cách chấm giữ nguyên. Các mục ghi trước ngày đó vẫn dùng tên cũ, còn đường dẫn lệnh đã đổi sang `lab/exam/`. Chạy lại ở commit cũ thì dùng đường dẫn cũ.

Yi hợp làm chuột thí nghiệm vì lời khuyên cho Yi phải đổi rất mạnh theo trận: sợ khống chế, sống nhờ đòn đánh, đi được nhiều đường, gặp Jax, Rammus hay Teemo thì phải chơi khác hẳn. Yuumi được chọn làm tướng thử thứ hai (chủ dự án quyết định ngày 26/12/2026) vì gần như ngược hẳn: tự mình không gây sát thương, giá trị nằm ở người được bám.

## Vì sao lần trước lệch hướng

- **Mỗi phần thành một sản phẩm riêng.** Strat cũ ghi rõ là không nạp phần tính toán của Laboratory, nên Lab tính gì cũng không tới tay người chơi.
- **Làm xong Core rồi mới được làm phần khác.** Core thì không bao giờ hết việc.
- **Giấy tờ lấn việc thật.** Lúc cất kho có khoảng 15,8 MB tài liệu và hồ sơ kiểm định, so với 2,9 MB mã.
- **Chờ bằng chứng trong game mới công nhận.** Bằng chứng không có, nên mọi thứ dừng ở mức "bị chặn".

## Đang ở đâu

**Quyết định của chủ dự án sau [#80](https://github.com/khoa412729/Rift-suite/pull/80).** Tạm dừng trang bị tại `95fe22e` ([CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52873935674) đạt 4/4). Sau khi Riot phát hành bản 8.0 của Tốc Chiến, xử lý chung [các tồn đọng trang bị đã ghi trong Core](../core/README.md#giới-hạn-dữ-liệu-trang-bị-trước-80) với thay đổi của bản mới. Đo lại độ bao phủ, kiểm các cơ chế còn ước lượng và tương tác nhiều món. Giữ mốc 1.367/1.367 theo hướng thực tế và 1.365/1.367 theo cách chấm cũ để đối chiếu.

**Các tướng đã làm trọn cũng được làm lại trang bị sau 8.0** (chủ dự án quyết định ngày 31/12/2026): Aatrox, Ahri, Akali, Master Yi, Yuumi, cùng với Akshan, Alistar, Ambessa, Amumu, Annie, Ashe, Aurelion Sol, Aurora, Bard, Blitzcrank, Brand, Braum, Caitlyn và Camille còn chưa làm phần này. Thứ tự: đưa thay đổi của 8.0 vào Core, xử lý phần trang bị chung ở trên, rồi tới từng tướng. Với mỗi tướng:
- Xem lại bộ đồ gốc, giày, ngọc, phép, bộ khi thắng thế, khi thua thế và bộ thứ hai theo 8.0.
- Xem lại các đề trang bị cũ trước khi chấm: món bị xóa hay đổi tác dụng thì sửa đề kèm lý do. Akshan, Alistar, Ambessa, Amumu, Annie, Ashe, Aurelion Sol, Aurora, Bard, Blitzcrank, Brand, Braum, Caitlyn và Camille cần viết đề mới.
- Chấm lại cả đề trước trận và trong trận, vì câu mua món tiếp theo cũng đổi theo.

### Kiểm định Core từ #63 (30/12/2026, giờ Việt Nam)

- Mốc đầu `837ffbb`, [CI](https://github.com/khoa412729/Rift-suite/actions/runs/52762324752) đạt bốn nhóm. Đo lại 1.339/1.367 câu trang bị. Đối chiếu `64d91ff` có 254 hàng khác hai đầu, 23 hàng đổi dạng, 147 hàng chưa ghép. Giữ #62 ở bản nháp, chặng 8 tạm dừng.
- Kiểm tra phần nhập tình hình và Rồng kế tiếp ở Trong trận. Tái hiện tràn 15 px ở 320×568. Sửa thử của #63 vẫn tràn 37 px ở 568×320 trên headless shell. Giữ cách xếp hẹp cho thanh bước tới 639 px, ghép hai câu hỏi trên một hàng từ 720 px. Kiểm lại 320–720 px ở cả hai chiều, gồm các điểm chuyển bố cục trên headless shell và Chromium. Giữ nguyên mức chạm tối thiểu và thời gian chờ.

#### Phạm vi và mốc đo lại

- Phần ngoài Core đã khép lại ở [#64](https://github.com/khoa412729/Rift-suite/pull/64), `e96da3f`, [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52768163073) đạt 4/4. Cả hai trình duyệt đạt 86/86 khi chạy riêng. Khi so file dựng với `837ffbb`, chỉ khác CSS. Chặng 8 và bản AI không thuộc đợt này.
- Kiểm lại từ `837ffbb` với `node lab/exam/audit-core.mjs --details`, `node lab/exam/lineups.mjs --rows`, `node lab/bench.mjs` và đủ 1.367 câu trang bị. Giữ bộ đối chứng gồm 1.548 trận và 10.836 trạng thái. Không lấy điểm trang bị hoặc tỉ lệ đúng chiều làm căn cứ sửa số.

| Nhóm | Dữ kiện lúc vào | Chỗ dùng, giả định và ảnh hưởng nếu sai |
|---|---|---|
| Tướng | 144, trong đó 120 dùng năng lượng. Khớp 957/960 dãy gốc với gói cũ sau khi áp thay đổi. Ba dãy của Nidalee và Ryze giữ số Riot. Tốc đánh khớp 141/141 có đối chứng. | `unit`, `role`, `score` dùng tướng ở mức trưởng thành giả định. Chưa có hồi máu tự nhiên hay đường tăng từng cấp để tính trao đổi ngắn. |
| Kỹ năng | 144 nội tại, 576 chiêu. 572 chiêu có số hồi, 4 theo điều kiện. Tầm có số 322, ước lượng 168, trống 86. Nguồn có 1.643 dãy, trước đây chỉ so được hai đầu của 1.473. | `read` và `unit` thường đưa số trung bình cho Lab. Hai đầu giống nhau chưa đủ phân biệt dạng, đơn vị, mục tiêu và số lần trúng. Tầm ảnh hưởng việc chọn người có thể lao vào. |
| Kho đồ, ngọc, phép | 118 món, 48 thành phần, 11 dạng nâng cấp. 597/597 giá và chỉ số tĩnh khớp, 109/110 công thức có đối chứng. 52 ngọc, 9 phép. | `app/data/items.json` và `parts.json` giữ tên cùng nhóm hoặc thuộc tính cho Strat. `builds`, `pools` không chứa 14 món. Có 20 ngọc và Thanh Tẩy ngoài bộ gốc và phụ. Các lựa chọn ngoài bộ có thể vẫn được chọn qua logic khác. Cần kiểm riêng cộng dồn, hồi nội tại, giải khống chế và điều kiện trong `unit`, `score`, `gear`. |
| Hệ thống và bản đồ | 10 bãi, 5 nhóm mục tiêu, 11 hiệu ứng, 4 loại trụ, 5 loại lính, 3 loại địa hình trong `core/map.json`. Mốc Cua khác bản cũ do Riot 7.3. | `app/data/map.json` có tên và câu mô tả. `epic`, `clear` dùng quy tắc Core nhưng 45 giây nửa vòng và ngưỡng hụt 5 giây là mô hình. Không coi là thời gian thực đo. |
| Dữ kiện ngoài Core | Trong `app/data` còn có tên và chiêu, 859 nhãn, 144 nhịp độ, 290 kèo đường, 207 bộ, 500 cặp khắc chế, 108 cặp phối hợp, lịch sử patch và tỉ lệ theo đường (185 chính, 5 phụ, 17 thiếu). | `champions`, `abilities`, `heroes`, `rhythm`, `duels`, `counters`, `synergies`, `runes`, `spells` còn văn bản phục vụ người chơi. Không suy ngược công thức từ lời khuyên. `app/data/patches.json` ghi hướng thay đổi, `meta.json` là mẫu có ngày và nguồn, tách khỏi dữ kiện cơ chế. |

#### Đối chiếu từng bậc

1. Theo mốc `837ffbb`, Yi Lab truy lại đủ 254 hàng khác số, 23 hàng đổi dạng và 147 hàng chưa ghép bằng mã nguồn. Bảng `core/ranks.json` giữ 6.202 giá trị thuộc 1.643 dãy, trong đó 11 dãy không tăng giảm đều. So với ảnh cũ có 1.637 bản chép khớp, 4 thay theo 7.3i (Diana W, Ezreal W, Seraphine Q) và 2 xung đột (Hwei EE, Rell W). Không tính dãy khớp là cơ chế đã xác minh. Xem cách tra tại [Core](../core/README.md#giá-trị-từng-bậc).
2. Sửa số cơ bản, hệ số hoặc thời lượng của Annie, Ashe, Bard, Draven, Fiora, Nilah, Rammus, Sion, Twitch. Giữ cùng 1.473 hàng thì còn 249 hàng khác hai đầu. Phép so rộng hơn có 277/1.588 khác, 55 không so hai đầu. Những con số ấy còn bao gồm các phép gộp, nhánh khác và mô hình Lab. Đối chiếu từng bậc là một phép kiểm riêng.
3. Dọn rừng đọc bậc hai của chiêu nâng đầu tiên ở cấp 4 khi hai đầu và đơn vị còn đúng. Giữ 7/51 trường hợp cần Bùa Xanh trước. Khớp lại trọng số trên 389 cặp, đúng chiều 363/500 và 73/111, thứ hạng 0,6975 và 0,6497. Trước khi khớp trọng số, 19 đầu ra trang bị đổi khi gặp đội có Draven, Ashe hoặc Rammus, cả 1.367 câu giữ kết quả cũ. Không thay ngưỡng.

#### Chỉ số tướng theo cấp

- [#65](https://github.com/khoa412729/Rift-suite/pull/65) đã gộp tại `7bed959`, [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52773032019) đạt 4/4. Đối chiếu 816 mức tăng chỉ số ở 144 tướng và 141 bộ hệ số tốc đánh theo Riot. Ba tướng còn lại dùng số suy dẫn. Hồi máu tự nhiên có 143 dãy theo nguồn lưu trữ và một xung đột Shyvana. Kiểm cả 2.160 trường hợp tướng và cấp, không dùng số chưa rõ làm 0.
- Tầm đánh theo cấp của Kayle, Tristana, theo Sương của Senna và trần tốc đánh của Zeri có phép thử riêng. Cấp đầu dọn rừng dùng đường tăng năng lượng suy dẫn, vẫn 7/51 cần Bùa Xanh trước. Số hồi máu theo cấp chưa dùng để dự đoán trực tiếp kết quả trụ đường.
- Sau khớp trọng số, thứ hạng 0,6988, chiều 361/500 và 72/111, nhóm riêng 0,6493. Đối chứng cùng trọng số mới khi tắt dữ kiện cấp cho cùng tám lần đổi chiều, ba đúng thêm và năm sai thêm. Ở nhóm riêng chỉ Blitzcrank gặp Milio đổi chiều. Không chỉnh số hay ngưỡng để gỡ điểm. Giữ nguyên kết quả 1.339/1.367, chỉ đổi chỗ Cuồng Cung và Nỏ Thần Dominik trong bộ Zeri khi gặp nhiều khống chế.

#### Trang bị và hiệu ứng khi giao tranh

- [#66](https://github.com/khoa412729/Rift-suite/pull/66) gộp tại `fc950ff`, [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52774876369) đạt 4/4. Theo yêu cầu mới sẽ dừng sau khi khép nhóm trang bị. Các phần khác giữ ở mốc đã nghiệm thu.
- Đối chiếu từng tình huống của #62, giữ nguyên PR nháp. Khi so đồ, Lab tách sát thương chuẩn, hồi từ đòn đánh, kỹ năng, vùng hiệu lực, hồi trước giảm trừ, trần lên quái và từng nguồn xuyên kháng. Đổi cách đọc máu cộng thêm của Nỏ Thần Dominik, hào quang Mặt Nạ Vực Thẳm, thời gian chờ hồi sinh của Giáp Thiên Thần, điều kiện Chùy Gai và số lớp Giáp Thiên Nhiên. Xem nguồn và giới hạn ở [Core](../core/README.md).
- Thử bỏ nội tại Lillia thì Lab không thấy nguồn dồn sát thương đủ rõ cho Giáp Thiên Thần của Ezreal đường giữa. Khi tính lại phấn hoa duy trì, Lab chỉ ra Lillia. Trong tình huống đối chứng cả ba địch được thay rồi món vẫn có giá hơn, giữ lý do không gán tên. Giáp Thiên Nhiên còn mâu thuẫn về loại sát thương tích lớp. Nếu chỉ tính chiêu gây sát thương phép, Hecarim rừng và Jarvan IV Baron gặp đội đỡ đòn đều bỏ món trị tuyến trước để lấy kháng phép.
- Trên bộ đề cố định được 1.339/1.367, giữ nguyên kết quả đúng hoặc sai ở từng câu so với #66. Có 244 bộ đổi đầu ra, 38 chỉ thay thứ tự. Hai vị trí của Olaf chỉ qua ở bản thử chưa giới hạn thời gian đánh tiếp sau khi hồi sinh. Không ghi nhận hai câu này. Không thay đáp án hoặc sàn trên main.
- `node lab/exam/audit-effects.mjs --details` tách 4.939 lần đổi số, 3.519 lần gỡ hiệu ứng và 223 lần đổi thời lượng. Kiểm soát 207/207 cặp tướng và đường, phản ứng của HP, giáp, kháng phép cùng chiều. `fit` cho 0,730 và 0,760. `bench` cho 364/500 và 75/111, thứ hạng 0,7004 và 0,6514. Phép so hai đầu trên cùng 1.473 dãy còn 244 khác. Thay đổi cách tính hay điểm số đều chưa xác nhận được cơ chế trong game.

#### Luật mua và biến đổi trang bị

- [#67](https://github.com/khoa412729/Rift-suite/pull/67) đã gộp tại `35a13ac`, [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52778649478) đạt 4/4. Review tự động về sau phát hiện bộ đọc bản vá chưa đọc được hệ số ghép trong cùng một công thức. Ví dụ gồm máu hiện tại nhân theo phép và hệ số chí mạng của trang bị. Giữ ca này trong nhóm kiểm cập nhật trang bị.
- Ghi đủ 151 đường ghép gồm 41 đường cho thành phần. `node core/check-shop.mjs` đối chiếu 151 đường theo biểu tượng, 150 theo tên trong gói lưu trữ. Trên ảnh, giá khác 7.3i dùng giá Riot mới hơn cho Bão Tố và Tro Tàn Định Mệnh. Ba công thức khác nguồn cũ giữ cả hai căn cứ trong [Core](../core/README.md#cửa-hàng-và-điều-kiện-biến-đổi). Chưa biết cách làm tròn tiền bán và có được tích lần thứ ba trong 10 giây của Vòng Thì Thầm.
- Đưa các nhóm mua về Core. Dây Chuyền Chuộc Tội là món kích hoạt, Vòng Thì Thầm thuộc hệ Nước Mắt. Thử 144 tướng × 5 đường × 5 chế độ với một đội hình địch cố định, thay khi trùng người. Trước điều chỉnh có 100 bộ chứa hai kích hoạt, sau điều chỉnh 0/3.600. Lời nhắc nâng giày đọc thời gian và chênh giá từ Core, không giả định người chơi đã đủ thời gian hay chưa nâng.
- Khi sửa luật mua, bộ Milio gặp nhiều khống chế từng đạt nhờ đề xuất cả Chuộc Tội và Chuông. Lab gom chiêu và trang bị có thể giải cho đồng đội thành một nút. Nay tính hai nguồn độc lập khi có hai lần trúng, không gỡ hai lần một khống chế. Giữ nguyên đề, nhóm mua và sàn.

#### Cập nhật và hoàn tác trang bị

- [#68](https://github.com/khoa412729/Rift-suite/pull/68) gộp tại `628b0a7`, [CI PR](https://github.com/khoa412729/Rift-suite/actions/runs/52780030658) đạt 4/4. Đối chiếu lại 1.339/1.367, 14 bộ thay đổi và không câu nào đổi kết quả đúng sai.
- Bộ cập nhật đọc tên Anh và Việt, giá mua, công thức nhiều tầng, số bản, hệ số và điều kiện cận/xa. Cùng một bản chỉ so với dữ kiện trước bản. Kiểm lại cả các món dùng thành phần vừa đổi giá. Không lấy lời chú thích, giá bán, tướng PC hay chỉ số của chế độ phụ thay cho dữ liệu Tốc Chiến. Sửa lỗi bỏ qua đơn vị ghép ở [review #67](https://github.com/khoa412729/Rift-suite/pull/67#discussion_r5099753249).
- Thử lại [7.3h](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3h/) ở EN và VI trên mốc cũ. Cả hai cùng thay nhánh cận chiến Gươm Vô Danh và hai chỉ số của Tro Tàn Định Mệnh. Giữ mốc dữ liệu 7.3i. Tách thao tác thuần số khỏi trường hợp thêm, xóa, làm lại, đổi đơn vị hoặc cơ chế chưa định danh được. Các trường hợp này phải đọc bài gốc và sửa Core thủ công.
- Dùng `node app/tools/read-patch.mjs --dry-run URL` để xem danh sách bảng cần ghi. Khi ghi thật, nếu một bảng lỗi thì khôi phục các bảng vừa thay. Với bản lưu trên máy, xóa một bản có thể làm bản sau mất số cũ tương ứng. Ứng dụng thông báo phần chưa áp dụng và thử lại khi khôi phục bản trước.

#### Trạng thái đã mua và các dạng nâng cấp

- [CI sau gộp #68](https://github.com/khoa412729/Rift-suite/actions/runs/52781399320) đạt 4/4. [#69](https://github.com/khoa412729/Rift-suite/pull/69) gộp tại `c510b96`, [CI PR](https://github.com/khoa412729/Rift-suite/actions/runs/52782513386) đạt 4/4. Đã tái hiện và sửa cả hai lỗi review trên `072959b`. Xếp thứ tự trang trước khi so giá của từng bản và nhận đúng cả “sát thương đánh xa” lẫn “sát thương tầm xa”.
- Khi có số cộng dồn, Lab tính từ 0 đến 700 cho Nước Mắt, tự đổi đúng bốn món ở trần, hoàn năng lượng theo hành động thực tế. Trượng Trường Sinh xét giây từ lúc mua, không lấy đồng hồ trận. Kiểm tra theo từng đòn của Muramana, từng nhịp hồi Vương Miện Khúc Ca và ngưỡng 35% máu của Quyền Trượng Đại Thiên Sứ. Khi thiếu trạng thái, phép so đồ trước trận vẫn là dự phóng. Không suy từ dự phóng rằng người chơi đã tích đủ.
- Bản lưu có tên sau nâng vẫn chỉ chiếm một ô và còn giữ dấu đã nâng khi mở lại. Loại món sai nhóm trước khi đếm sáu ô, không gợi ý nâng lại giày đã nâng, không đổi món khi còn chờ nhiệm vụ. Đổi tướng cũng bỏ trạng thái đã nâng. Các ca mới tái hiện lỗi cũ trước khi sửa. Cụm kiểm cập nhật, trạng thái, cửa hàng và biến đổi đạt 104/104. Kiểm phần Trong trận đạt 36/36.

#### Đối chiếu bộ trang bị theo từng câu

- [CI sau gộp #69](https://github.com/khoa412729/Rift-suite/actions/runs/52783634853) đạt 4/4. [#70](https://github.com/khoa412729/Rift-suite/pull/70) gộp tại `b4c3187`, [CI PR](https://github.com/khoa412729/Rift-suite/actions/runs/52783732901) đạt 4/4.
- `node lab/exam/review-gear.mjs --details` đo lại đúng 207 cặp, 1.367 câu qua đường dựng bộ đồ của sản phẩm. Thêm `--compare <tệp JSON lần trước>` để đối chiếu từng tướng, đường, đội địch, kể cả thứ tự, giày, phép và trường hợp đổi đúng/sai. Giữ tệp chi tiết bên ngoài sản phẩm.
- Ở #70, 1.339 câu đạt, mọi lựa chọn trong đề giữ nguyên so với #68. 99/118 món hiện trong bộ theo trận kể cả món đầu và nhiệm vụ, 91 món đi vào tiêu chí chấm, 101 hiện khi có lợi thế, 97 khi thất thế. 16 món chưa gặp kể cả phương án thay thế, 14 món ngoài cả bộ gốc, hướng phụ, danh sách mua thêm và thay thế ở các trận này.
- Đã phân loại 28 câu lệch bằng cách thử lại chính tiêu chí cũ. 3 đổi nhóm chấm, 2 đổi bộ mốc, 1 thiếu tiêu chí cho hướng đang dùng, 6 chỉ đổi thứ tự, 4 vướng cùng nhóm kích hoạt với món mở đầu của Kennen, 2 bị bỏ món có sẵn khi điều chỉnh bộ của Mel và Veigar, 10 có cách thay món khác. Đây là các phép thử giả định, chưa đủ căn cứ đổi đề hay ép Lab chọn món.

#### Trang bị theo trạng thái và căn cứ từng trường

- [CI sau gộp #70](https://github.com/khoa412729/Rift-suite/actions/runs/52784731749) đạt 4/4. [#71](https://github.com/khoa412729/Rift-suite/pull/71) gộp tại `d36ee6e`, [CI PR](https://github.com/khoa412729/Rift-suite/actions/runs/52785778943) và [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52786781879) cùng đạt 4/4.
- `fd2171f`, `d43e98f` gắn địa chỉ 186 ghi chép của chủ dự án và 69 thay đổi đã lưu cho 118 món, 48 thành phần và 11 dạng nâng cấp. `node lab/exam/audit-items.mjs --details` so được 621 giá và chỉ số, gồm 579 có nguồn, 41 khớp hai nguồn và 1 theo thay đổi mới hơn của Riot (Stormsurge). Sáu giá kế thừa từ món trước được ghi riêng là suy dẫn. Đây là số giá và chỉ số, không phải số hiệu ứng.
- Giày, giải khống chế, điều kiện nhận lá chắn, hỗ trợ đồng minh, tích đòn, tích điện và kích hoạt nhiều tia đã có kiểm thử theo sự kiện. Gỡ khi bị khống chế, miễn ngay trước khi trúng và di dời được xét riêng. Băng Giáp cần đúng dạng, đúng mục tiêu và số tướng gần đó. Lư Hương và Trượng Lưu Thủy cấp hiệu ứng cho cả hai người trong 6 giây. Đã sửa hồi quy Yi, Jinx, chí mạng Yun Tal và vai trò xuyên giáp khi tính cả cộng dồn, giữ nguyên các ngưỡng kiểm định cũ.
- Trước khi sửa Chiến Giáp theo review, đã chạy 517 kiểm thử tập trung và so đủ 1.367 câu với #70. 231 câu đổi đầu ra, gồm 132 đổi món, 91 chỉ đổi thứ tự trong danh sách món, 13 đổi giày, 5 đổi phép (có thể trùng nhóm). Fiora đường Baron gặp đội nhiều đỡ đòn có Gươm Suy Vong, Janna hỗ trợ gặp đội áp sát có Dây Chuyền. 1.341 đạt, không mất câu nào. 26 còn lệch gồm 8 phương án thay món, 6 thứ tự, 4 vướng nhóm, 3 nhóm chấm, 2 bộ mốc, 2 bỏ món trong bộ và 1 thiếu tiêu chí. Lựa chọn của Lissandra nhạy với thay đổi ở các đội tham chiếu, kể cả việc bỏ hồi 4 giây không có căn cứ của Phong Thần Kiếm. Không dùng điểm tăng để xác nhận số liệu.
- Lần ghép đầu trên #72 còn trượt tình huống A5 của Yi giữa trận. Phép so sát thương sau ba món quên phần tốc đánh cộng dồn của Cuồng Đao. Đã thêm đối chứng đổi một hệ số trên hai tướng, sửa cùng cửa sổ với phép so đồ và giữ riêng độ bền trước giao tranh. 35/35 kiểm tra tập trung đạt lại.
- Review trên #72 phát hiện phép so bộ đồ đã bỏ sót Chiến Giáp khi thiếu trạng thái thực. Khi so giao tranh liên tục 8 giây, chỉ ước lượng cộng giáp, kháng phép và kháng hiệu ứng trong 3 giây sau khi đủ 5 tầng. Nếu có số giây thực, xét ngay đúng mốc. Đã đối chứng bằng cách thay chu kỳ mỗi tầng và bỏ riêng nội tại. Đồng thời bỏ dòng trắng thừa trong `items.json` làm ghi lại tệp không khớp. 49/49 kiểm thử tập trung đạt.
- Tạm ngưng theo yêu cầu chủ dự án sau gói này. Các thử nghiệm cục bộ chưa gộp vào sản phẩm gồm sự kiện thành phần, 7 món đấu sĩ, 11 món phép và bản nháp nhóm chí mạng còn một lỗi kiểm thử ở nhánh riêng. Cần đối chiếu tiếp Kiếm Phép, các hiệu ứng chí mạng và đòn đánh còn lại, khiên trang bị khi tính phá khiên và điều kiện chỉ áp lên tướng lúc đánh quái. Không mở chặng khác. Giữ bản dữ liệu 7.3i và PR #62 ở Draft.

#### Hoàn tất tích hợp nhóm trang bị còn lại

- [#72](https://github.com/khoa412729/Rift-suite/pull/72) tại `36aa6c0`, [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52791134422) đạt 4/4. #73 chỉ sửa tài liệu. Chủ dự án yêu cầu làm tiếp đến hết trang bị rồi ngưng. Cả bốn nhóm cục bộ đã được tích hợp trên `dev/items-complete`. Không cần khôi phục bản nháp cũ.
- `70c8f23`, `5510670`, `c3ab749`, `0e814d2`, `2c18b08`, `374e032`, `71b4fe0` đưa vào điều kiện của thành phần, Kiếm Phép, đồ phép, đấu sĩ, chí mạng, giảm hồi máu và phá khiên. Kiểm từng giá trị của 27 thay đổi hiệu ứng ngoài 621 dòng giá và chỉ số. Ma trận 177 tên × 207 bộ theo đường kiểm kết quả hữu hạn cho tướng và mục tiêu lớn. Đây là kiểm tra phép tính.
- Khi ghép, Rìu Đại Mãng Xà đã bị bỏ sót trên loạt đạn thay đòn thường. Đã tách tỷ lệ sát thương của đạn khỏi giới hạn số lần kích. Việc đổi trang bị cũng làm lộ lỗi tính khống chế cần kết liễu cho lượt mở giao tranh. Đã kiểm bằng cách thay riêng điều kiện chiêu. Chạy lại `lab/fit.mjs` cho cùng trọng số. HTML ngoại tuyến 2.852.525 byte.
- [#74](https://github.com/khoa412729/Rift-suite/pull/74) giữ cả 21 ngưỡng, so từng câu với #72 được 1.341/1.367. 59 câu đổi đầu ra, trong đó 28 đổi món, 22 chỉ đổi thứ tự trong danh sách món và 12 đổi giày, các nhóm có giao nhau. Không câu nào đổi đúng sai. Cả 3.600 bộ ở năm chế độ hợp lệ.
- Lần CI đầu phát hiện ghi lại bảng cửa hàng lệch một khoảng trắng và dự báo Baron thiếu phần tăng chí mạng Yun Tal trong lượt, phần người trao Lư Hương và giảm giáp cho chính người gây hiệu ứng. Đã sửa, giữ ngưỡng tốc độ cũ và dùng cùng quy ước cho sát thương theo máu chưa rõ trần lên quái. Ở lần kế tiếp, kiểm thử đốt chỉ ra rằng phép tính trực tiếp phải giữ máu quái đã nhập. Đã tách chế độ dự báo khỏi phép tính trực tiếp và kiểm cả hai với cùng bộ trang bị. Thêm kiểm tra sàn Búa Rìu khi tính sát thương có thể mất vì trượt. Cùng buổi thử Tro Tàn, ghi thêm máu mất từng giây với Liandry trên quái thường và mục tiêu lớn để kiểm tra trần.

#### Khép các PR còn mở (31/12/2026, giờ Việt Nam)

- Chủ dự án yêu cầu xử lý hết PR còn sót. [#74](https://github.com/khoa412729/Rift-suite/pull/74) khép nhóm trang bị. [#62](https://github.com/khoa412729/Rift-suite/pull/62) đóng, không gộp: so từng mục với `011ee97` thì 10/13 dữ kiện trùng, 3 dữ kiện còn lại (Ambessa, Fiddlesticks, Vayne) đã có bản đầy đủ hơn, các tệp kiểm thử đều có mặt hoặc rộng hơn.
- Phần duy nhất của #62 chưa có là đọc dòng hút máu trong ghi chú bản vá. Đã đưa vào `lab/revise.js`: phân biệt hút máu từ kỹ năng, hút máu vật lý và hút máu toàn phần, không đổi nhầm khi hai loại trùng số. Dòng chỉ ghi "hồi máu" nay cũng đổi được phần hồi theo sát thương của Camille, Fiddlesticks, Lee Sin.
- Chủ dự án bỏ yêu cầu kiểm chứng trong game. Các câu yêu cầu thử, quay hay đo trong trận đã gỡ khỏi tài liệu này và `core/README.md`, chỗ nguồn còn mâu thuẫn ghi là giả định.
- Akshan, Alistar, Ambessa, Amumu, Annie, Ashe, Aurelion Sol và Aurora ở chặng 8 làm xong cùng ngày, trừ trang bị.
- Ngày 01/01/2027 soát lại lời khuyên của cả 11 tướng chữ A, trừ trang bị. Kết quả ở cuối phần chặng 8.
- Cùng ngày chủ dự án bảo làm tiếp chữ B (Bard, Blitzcrank, Brand, Braum), cũng trừ trang bị. Cả bốn tướng đã xong.
- Cùng ngày chủ dự án bảo bắt đầu chữ C (Caitlyn, Camille, Cho'Gath, Corki), cũng trừ trang bị. Cả bốn tướng đã xong.
- Cùng ngày chủ dự án bảo làm chữ D (Darius, Diana, Dr. Mundo, Draven), cũng trừ trang bị. Cả bốn đã xong.
- Ngày 02/01/2027 chủ dự án bảo bắt đầu chữ E (Ekko, Evelynn, Ezreal), cũng trừ trang bị. Cả ba đã xong, chữ F chờ chủ dự án bảo.
- Cùng ngày chủ dự án bảo soát nốt 8 tướng chữ B và C, trừ trang bị. Kết quả ở cuối phần chặng 8.

#### Kiểm từng câu trang bị còn lệch sau #75

- [#74](https://github.com/khoa412729/Rift-suite/pull/74) tại `7c2627f`, [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52860987411) đạt 4/4. Nền #75 tại `4132a67`. Chạy lại `node lab/exam/review-gear.mjs --details` và so bằng `--compare` cho 207 cặp, 1.341/1.367. Không đổi bộ, câu đúng sai hoặc 21 ngưỡng. Không có căn cứ sửa số liệu Core chỉ từ các câu này.
- Công cụ giữ điểm cũ và đối chiếu thêm hướng thật sự được chọn trên cả câu đúng lẫn sai (`branch`). 5 câu trượt chuyển thành đạt khi dùng đúng nhóm hoặc mốc. Hai câu không có tiêu chí ở hướng đã chọn, kể cả Kayn gặp khiên vốn được tính đúng. Có thêm Malphite gặp đội lao vào, chơi phép và mua Đồng Hồ ở vị trí 3, đạt tiêu chí vốn chỉ có cho pháp sư trong hai hướng của tướng này. Không bù các kết quả này vào điểm gốc.
- Bảng theo thứ tự 26 câu trượt. Số câu tính từ 1 trong toàn bộ đề. Vị trí mua không tính giày. Thử độc lập mỗi phương án ứng dụng đưa ra (`alternatives`), bỏ đúng món, giữ đúng ô và kiểm nhóm loại trừ. 10 câu có phương án đạt, gồm 6 câu cần đổi cả món đầu. Không cộng điểm cho gợi ý có điều kiện. Nhóm còn lại gồm 6 câu lệch cách chấm, 6 câu thứ tự và 4 câu thiếu xuyên phép sớm dù gợi ý thay có Trượng Hư Vô ở ô 5.

| STT | Câu | Tướng và tình huống | Điểm vướng |
|---|---|---|---|
| 1 | 139 | Camille Baron · nhiều đỡ đòn | Rìu Đen và Gươm Suy Vong thiếu lý do đổi đủ mạnh. Đổi Vũ Điệu Tử Thần lấy Rìu Đen ở ô 5 thì đạt. |
| 2 | 208 | Ekko rừng · nhiều đỡ đòn | Trượng Hư Vô ở ô 5. Đổi chỗ với Dây Chuyền Chữ Thập ở ô 3 thì đạt. |
| 3 | 216 | Ekko giữa · nhiều đỡ đòn | Trượng Hư Vô ở ô 5. Đổi chỗ với Dây Chuyền Chữ Thập ở ô 3 thì đạt. |
| 4 | 275 | Galio giữa · nhiều đỡ đòn | Trượng Hư Vô có lý do chống chịu nhưng chưa vượt ngưỡng thay món. Gợi ý thay Mũ Phù Thủy ở ô 5 vẫn muộn. |
| 5 | 514 | Kayn rừng · nhiều đỡ đòn | Đề chấm sát thủ. Dạng Darkin có Rìu Đen và Gươm Suy Vong, đạt tiêu chí đấu sĩ. |
| 6 | 519 | Kennen Baron · sát thương vật lý | Đai Tên Lửa chiếm ô đầu và cùng nhóm kích hoạt với Đồng Hồ. Phương án đổi trực tiếp ô đầu thì đạt. |
| 7 | 521 | Kennen Baron · nhiều đỡ đòn | Trượng Hư Vô ở ô 4. Đổi chỗ với Ngọc Vô Cực ở ô 3 thì đạt. |
| 8 | 524 | Kennen Baron · lao vào | Đồng Hồ chỉ có thể thay Đai Tên Lửa ở ô đầu. Bộ chính khóa ô này. |
| 9 | 527 | Kennen giữa · sát thương vật lý | Đai Tên Lửa chiếm ô đầu và cùng nhóm kích hoạt với Đồng Hồ. Phương án đổi trực tiếp ô đầu thì đạt. |
| 10 | 529 | Kennen giữa · nhiều đỡ đòn | Trượng Hư Vô ở ô 4. Đổi chỗ với Ngọc Vô Cực ở ô 3 thì đạt. |
| 11 | 532 | Kennen giữa · lao vào | Đồng Hồ chỉ có thể thay Đai Tên Lửa ở ô đầu. Bộ chính khóa ô này. |
| 12 | 605 | Malphite Baron · sát thương phép | Chơi phép có Dây Chuyền Chữ Thập, đạt yêu cầu pháp sư. Đề đòi ba món kháng phép của đỡ đòn. |
| 13 | 606 | Malphite Baron · sát thương vật lý | Chơi phép có Đồng Hồ ở ô 3. Đề vẫn đòi giáp và giày của đỡ đòn. |
| 14 | 609 | Malphite Baron · ít áp lực | Giữ nguyên năm món nhánh phép. Đề so với bộ đỡ đòn nên đếm nhầm số món thay. |
| 15 | 610 | Malphite Baron · hỗn hợp | Chơi phép nhưng đề hỗn hợp chỉ có tiêu chí cho đỡ đòn và đấu sĩ. Thiếu tiêu chí riêng. |
| 16 | 642 | Mel giữa · nhiều đỡ đòn | Sau khi chọn Dây Chuyền Chữ Thập, Lab thay Trượng Hư Vô bằng Liandry. Phương án đưa Trượng về ô 5 vẫn muộn. |
| 17 | 656 | Miss Fortune Rồng · ít áp lực | Chuyển sang sát lực và chỉ thay một món so với nhánh đó. Đề so với bộ chí mạng. |
| 18 | 754 | Olaf Baron · nhiều đỡ đòn | Gươm Suy Vong xếp sau Giáp Thiên Nhiên rồi mất lý do đổi. Gợi ý Rìu Đen thay Vũ Điệu Tử Thần thì đạt. |
| 19 | 761 | Olaf rừng · nhiều đỡ đòn | Gươm Suy Vong xếp sau Giáp Thiên Nhiên rồi mất lý do đổi. Gợi ý Rìu Đen thay Vũ Điệu Tử Thần thì đạt. |
| 20 | 882 | Ryze giữa · nhiều đỡ đòn | Trượng Hư Vô ở ô 4. Đổi chỗ với Quyền Trượng Thiên Thần ở ô 3 thì đạt đề, cần cân nhắc tích năng lượng. |
| 21 | 923 | Sett Baron · nhiều đỡ đòn | Rìu Đen thiếu lý do đổi đủ mạnh. Thay Giáp Liệt Sĩ ở ô 5 thì đạt. |
| 22 | 1003 | Swain giữa · nhiều đỡ đòn | Trượng Hư Vô ở ô 5. Đổi chỗ với Trượng Pha Lê ở ô 3 thì đạt. |
| 23 | 1109 | Twisted Fate giữa · nhiều đỡ đòn | Trượng Hư Vô xếp sau Dây Chuyền Chữ Thập và Liandry. Phương án thay Mũ Phù Thủy ở ô 5 vẫn muộn. |
| 24 | 1154 | Veigar giữa · nhiều đỡ đòn | Lab thay Trượng Hư Vô bằng Liandry. Gợi ý thay Ngọc Vô Cực ở ô 5 vẫn muộn. |
| 25 | 1273 | Yasuo Baron · hỗn hợp | Chỉ Vũ Điệu Tử Thần có giáp hoặc kháng phép. Chùy Gai cùng nhóm với Nỏ Tử Thủ, thay ô đầu thì đạt. |
| 26 | 1280 | Yasuo giữa · hỗn hợp | Chỉ Vũ Điệu Tử Thần có giáp hoặc kháng phép. Chùy Gai cùng nhóm với Nỏ Tử Thủ, thay ô đầu thì đạt. |

#### Xử lý 26 câu và các cơ chế trang bị còn lệch

- Nền [#76](https://github.com/khoa412729/Rift-suite/pull/76) tại `095b3c7`, [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52864283753) đạt 4/4. Phạm vi dừng ở trang bị. Giữ nguyên đề 1.367 câu trên 207 cặp và nâng sáu ngưỡng theo kiểu lên đồ. Đối chiếu bằng `node lab/exam/review-gear.mjs --details --compare <bản JSON #76>`.
- STT 1–4, 7, 10, 16, 18–24 trong bảng trên gồm 14 câu gặp nhiều đỡ đòn. Lab ước lượng phần sát thương bị chặn bởi kháng dương ở ba và năm món. Khi biết đủ năm địch, cả máu và sức cản loại sát thương chính đều vượt trung bình hai độ lệch chuẩn của đội tham chiếu và có nhiều mục tiêu bền, giữ một ô xuyên kháng phép hoặc giảm giáp theo danh sách được phép. Giữ các món lõi, có thể đổi thứ tự. Đây là dự báo theo bộ thường dùng, không có thông tin mua thực tế.
- STT 6, 8, 9, 11 dùng hướng Kennen có ngưng đọng khi gặp áp sát thiên vật lý. STT 25–26 dùng hướng Yasuo có kháng phép và tốc đánh khi nhiều nguồn sát thương cả hai loại. Hai hướng giữ luật loại trừ, không mua đồng thời hai món cùng nhóm.
- Đề gốc tăng từ 1.341 lên 1.361, không mất câu đúng. Sáu câu còn trượt đề gốc gồm Kayn gặp đỡ đòn, Malphite gặp phép, vật lý, đội ít thiên lệch hoặc hỗn hợp và Miss Fortune gặp đội ít thiên lệch. Ba câu dùng nhóm của hướng mặc định, hai câu so với bộ mặc định và một câu thiếu tiêu chí. `selected` chấm riêng theo bộ thực tế, gồm cả câu áp sát chỉ xuất hiện ở hướng phụ. Hai tiêu chí bổ sung yêu cầu pháp sư có ngưng đọng và xuyên kháng phép theo phần trăm từ món sức mạnh phép thuật, đấu sĩ có món công vật lý giảm lá chắn. Đã kiểm loại từng hiệu ứng. Đây là kiểm tra tính nhất quán trên các tình huống đã biết, không đo độ tối ưu trong trận thật.
- Cây ghép lưu cả căn cứ ảnh và ba quyết định theo Riot cho Seeker's Armguard, Yun Tal Wildarrows và Immortal Shieldbow. Phí ghép lần lượt 100, 100 và 900 vàng. Đã chỉnh Gươm Suy Vong, Luden, Vòng Thì Thầm, Giày Đỏ, Giáp Thiên Nhiên. Tách thứ tự chí mạng, đòn lặp, thời gian đốt, phá khiên, nhịp Búa Tiến Công và giảm giáp Rìu Đen theo mục tiêu. Chi tiết nguồn và giả định trong `core/README.md`. Không tự cấp trạng thái đã kích hoạt của đồng đội khi thiếu sự kiện.
- [Lượt CI đầu #78](https://github.com/khoa412729/Rift-suite/actions/runs/52866685134) bắt được hai hồi quy. Khi Jinx có Yun Tal, phép bảo vệ của Alistar đổi ở sát ngưỡng nếu chỉ tính ba món. Lab so cùng đối thủ ở ba và năm món, yêu cầu cùng nguyên nhân và có người gây áp lực chung ở cả hai mốc. Rút ngắn lời giải thích cho hai hướng mới, giữ giới hạn 140 chữ.

#### Kiểm tra hướng mua của sáu câu sau #78

- Nền [#78](https://github.com/khoa412729/Rift-suite/pull/78) tại `1dcddc1`, [CI sau gộp](https://github.com/khoa412729/Rift-suite/actions/runs/52869435165) đạt 4/4. Kiểm tra lựa chọn hướng trước khi chấm các món trong hướng đó.
- Câu 605, 606, 609, 610 đều có Vi rừng, Orianna, Jinx, Lulu. Vi lao vào bắt người, bộ đấu sĩ không đảm nhận chắc chắn vai trò đỡ đòn chính. Malphite giữ hướng chống chịu để tuyến sau có người che chắn. Ưu tiên kháng phép trước đội phép, giáp trước đội vật lý và cả hai loại kháng khi gặp hỗn hợp. Đội ít áp lực vẫn có Kha'Zix đe dọa Jinx. Chỉ tự đổi sang phép khi đã có đồng minh tuyến trước với bộ đỡ đòn ở đúng đường và đối phương đủ mỏng. Đây là dự báo theo bộ thường dùng. Chủ động chọn hướng phép vẫn được. Kiểm đối chứng bằng cách thay riêng Vi bằng Amumu.
- Câu 514 giữ Kayn đỏ trước Ornn, Sion, Galio, Cho'Gath và Braum. Rìu Đen hỗ trợ cả Jinx và dạng đỏ có hồi phục khi đánh kéo dài. Câu 656 giữ Miss Fortune sát lực vì Ornn và Vi tạo thời gian cho chiêu cuối trước đội ít giáp, Kiếm Ác Xà đối phó lá chắn Lux và Janna. Kiểm tra ngược khi bỏ các điều kiện trên.
- Giữ nguyên đề gốc và nâng ngưỡng đỡ đòn từ 122 lên 126. Hai câu Kayn và Miss Fortune vẫn bị chấm theo hướng mặc định. Trường hợp áp sát của Malphite từng là câu phụ riêng cho pháp sư. Giữ kiểm thử câu này với Amumu để bảo đảm vẫn chấm khi vào đúng hướng.

#### Chấm hướng thực tế trong đề chính

- [#79](https://github.com/khoa412729/Rift-suite/pull/79) tại `82ebc1a` đạt 1.365/1.367 theo cách cũ. Từ đây giữ danh sách câu và nhóm thống kê theo kiểu mặc định, chọn tiêu chí theo hướng mua và so với bộ chưa điều chỉnh của chính hướng đó. Nếu nhóm mới thiếu tiêu chí, vẫn phải vượt điều kiện gốc. Giữ `legacyOk` và `legacyCorrect` để theo dõi cách cũ. Đối chiếu riêng các thay đổi hướng trong `branch` vẫn dùng mốc cũ.
- Câu 514 chấm Kayn đỏ theo đấu sĩ và kiểm giảm hoặc xuyên giáp sớm. Câu 656 so Miss Fortune với bộ sát lực, kiểm giảm khiên sớm trước Lux và Janna. Kiểm thử âm buộc trượt nếu bỏ các món trị giáp và máu của đấu sĩ hoặc thay hai món của bộ sát lực. Các kiểm thử riêng giữ điều kiện chọn hướng. Không đổi bộ đề xuất của sản phẩm trong lần sửa cách chấm này.

### Mốc trước khi kiểm định Core

**Tạm dừng ngày 30/12/2026 ở bản sản phẩm `118aa5a`.** Xem [bàn giao đợt kiểm toán](#bàn-giao-đợt-kiểm-toán-ngày-30122026) và [34 câu trang bị](#đối-chiếu-từng-câu-trang-bị) bên dưới. Các con số từng chặng ghi lại thời điểm nghiệm thu chặng đó.

**Bộ đề: Yi đạt 42/42 câu từ chặng 4 tới nay; Yuumi đạt 28/28 câu từ chặng 6; bộ đề giao tranh cho mọi lối chơi đạt 79/79 ở chặng 7; bộ đề giữa trận: Yi 33/33, Yuumi 29/29.** Lúc đầu là 22/41, sau chặng 1 là 37/41, sau chặng 2 là 41/42. Kỳ vọng được viết trước khi viết phần Lab trả lời chúng; câu thứ 42 được thêm ở chặng 2 khi đọc lại bộ trang bị lúc thua thế và thấy sai.

| Phần | Lúc đầu | Sau chặng 1 | Sau chặng 2 | Sau chặng 4 | Nhận xét |
|---|---|---|---|---|---|
| Trang bị | 7/8 | 7/8 | 9/9 | 9/9 | Món đổi và thứ tự mua do Lab chọn, kèm tên tướng gây ra |
| Ngọc và phép | 3/5 | 3/5 | 5/5 | 5/5 | Chỉ đổi khi địch có nhiều khống chế mạnh |
| Đi đường, kể cả sai đường | 6/12 | 12/12 | 12/12 | 12/12 | Nêu đúng chiêu chặn đòn đánh: W của Shen, W của Nasus, E của Malphite |
| Đi rừng gặp rừng dị | 4/7 | 7/7 | 7/7 | 7/7 | Gặp Jax, Rammus, Shen thì nói rõ tránh vì chiêu nào |
| Giao tranh | 1/7 | 7/7 | 7/7 | 7/7 | Nêu chiêu phải chờ, mục tiêu và lý do; địch không có khống chế thì khuyên vào ngay |
| Chọn tướng | 1/2 | 1/2 | 1/2 | 2/2 | Địch không có khống chế cứng thì Yi nằm trong gợi ý |

**Độ thích ứng: giữ một tướng, đổi cả chín người còn lại, 300 trận, mỗi dòng một đường cố định.** Con số là tỉ lệ trận ra đúng phương án hay gặp nhất; càng thấp càng thích ứng. Từ chặng 3, phép đo đọc đúng chữ đang hiện ở bước Sẵn sàng. Số trong bảng đo lại sau chặng 7; cột trang bị ghi kèm số của chặng 5, cột giao tranh ghi kèm số của chặng 6.

| Tướng | Trang bị | Ngọc | Phép | Đầu trận | Giao tranh | Hướng thắng |
|---|---|---|---|---|---|---|
| Master Yi, rừng | 25% (31%) | 99% | 100% | 31% | 13% (13%) | 26% |
| Master Yi, Baron | 25% (36%) | 99% | 84% | 27% | 14% (13%) | 23% |
| Rammus, rừng | 58% (61%) | 100% | 100% | 13% | 10% (39%) | 16% |
| Volibear, rừng | 38% | 100% | 100% | 25% | 7% | 14% |
| Darius, Baron | 35% (58%) | 96% | 100% | 15% | 11% (87%) | 16% |
| Ahri, giữa | 47% (70%) | 100% | 95% | 20% | 8% (43%) | 25% |
| Jinx, Rồng | 43% (76%) | 82% | 96% | 19% | 5% (38%) | 23% |
| Leona, hỗ trợ | 29% (47%) | 85% | 85% | 10% | 9% (76%) | 28% |
| Yuumi, hỗ trợ | 56% | 100% | 100% | 25% | 39% (39%) | 43% |

Câu giao tranh của cả 144 tướng nay do Lab tính. Phần đi đường và cách thắng của đội ở bước Sẵn sàng vẫn dựa vào 859 nhãn gán tay và 144 dòng chấm nhịp độ bằng tay; bước Cấm và Chọn thì không. Chặng 8 bỏ dần chỗ này theo từng tướng.

**Core** đã đủ 144 tướng, 118 trang bị, 48 thành phần, 52 ngọc, 9 phép và bản đồ, theo bản 7.3i. Còn thiếu: 168 chiêu mới có tầm ước lượng, và 15 chiêu lướt hoặc tỏa quanh mình chưa có số tầm.

Đo ngày 27/12/2026, tăng hoặc giảm từng tầm ước lượng một mức: 146 chiêu không làm đổi gì, 74 trong 1.780 lượt thử đổi chữ, 5 lượt đổi trang bị. Trong 15 chiêu làm đổi từ 20% số lượt thử trở lên, 14 chiêu đã có số thật: bốn chiêu từ nguồn công khai ngày 28/12/2026, mười chiêu đo từ ảnh phòng tập của chủ dự án ngày 29/12/2026 (danh sách và cách đo ở `core/README.md`). Chiêu còn lại là chiêu 2 của Nunu & Willump, không có tầm cố định.

Số thật làm lộ hai chỗ Lab tính lệch, đã sửa cùng ngày. Volibear từng được tính là mở giao tranh được nhờ tầm chiêu cuối đoán quá xa (900); nay Lab tính thêm việc cú nhảy không cản được. Aatrox nằm sát mức chia giữa lối mua món sát thương và lối mua món phòng thủ (`HARM` trong `lab/gear.js`), nên mức này hạ từ 0,5 xuống 0,47. Mức mới cũng đưa Darius sang lối mua món sát thương: Sterak's Gage luôn giữ được chỗ, đúng với các bộ đồ công khai của Darius đọc ngày 29/12/2026, nhưng số trận gặp ba tướng phép mà thiếu kháng phép tăng từ 5 lên 14 trong 40. Vì vậy món phòng thủ thuần trong bộ lõi, như Dead Man's Plate, nay nhường chỗ khi loại sát thương của địch đổi, và số đó về 6.

Bản 8.0 dự kiến ra đầu tháng 1/2027 và đổi nhiều tướng, trang bị, ngọc, bản đồ (theo trang của người hâm mộ, có thể thay đổi). Đề xuất của Claude, chủ dự án chưa trả lời: chờ patch notes chính thức của Riot rồi mới sửa tiếp Core.

**Lab** đã đưa vào app phần trang bị, ngọc, phép cho cả 144 tướng (`lab/gear.js`, `score.js`, `aid.js`); phần giao tranh của mọi tướng (`lab/clash.js`), riêng Yi dùng `lab/fight.js` và Yuumi dùng `lab/aid.js`; phần cấm và chọn (`lab/meet.js`, `role.js`, `team.js`, `pair.js`) dùng cho cả 144 tướng. Từ ngày 26/12/2026 có thêm `lab/clear.js`: tính vòng dọn rừng đầu để biết tướng nào phải lấy Bùa Xanh trước, nên kế hoạch đổi theo bên chọn. Bản thử trước chặng 2 cho thấy nên tính theo cách nào:

- Hỏi "ai thắng khi đấu tay đôi" thì chỉ đúng khoảng 54–58% trên 500 cặp khắc chế đã biết. Chưa đủ tin.
- Hỏi "trong trận này món nào đáng giá hơn bình thường" thì tốt hơn nhiều. Trên 25 phép so sánh, thử ở bốn mức giả định: loại sát thương đúng 10/10 ở cả bốn mức; khống chế 5–6/6; địch đỡ đòn 2–4/4; hồi máu chỉ 2/5. Đáp án của 25 phép này là kiến thức phổ thông, nhưng được viết sau khi đã xem một phần kết quả, nên chỉ coi là dấu hiệu tốt, chưa phải bằng chứng.

Kết luận: Lab phải **so trận này với trận bình thường** thay vì đoán ai thắng. Ở chỗ đã có số liệu thật (tỉ lệ thắng, khắc chế đã đối chiếu) thì số liệu được ưu tiên hơn phép tính.

### Kiểm toán trước khi tiếp tục chặng 8 (30/12/2026, giờ Việt Nam)

Mốc đầu là [PR #47](https://github.com/khoa412729/Rift-suite/pull/47), `82f870b`. CI trên main [đạt](https://github.com/khoa412729/Rift-suite/actions/runs/52453817048). Dựng lại khớp từng byte (2.596.814 byte), Core + Lab + Yi Lab 200/200, trang bị 1.333/1.367. Không thay sàn, không làm tiếp từng tướng, không cập nhật artifact AI trong đợt này.

- Trong trận, khi Zed vừa mạnh vừa vắng, mục giao tranh bỏ Zed nhưng mục Nên làm vẫn dặn Yi giữ chiêu 1 để né Zed. Nay Lab xét người đang có mặt khi giao việc và vẫn xét cả đội hình khi mua đồ. Khi mỗi bên còn một người, không suy ra lợi thế đấu tay đôi từ giá trị của người vắng. Khi chưa nhập người đi rừng, không gọi Baron dựa vào giả định đối phương không cướp được. Người đi rừng vắng cũng không chứng minh rừng trống.
- Năm ca mới đều hỏng ở mốc đầu, đạt sau khi sửa. Thử thêm đủ 512 tập người vắng của một trận. Đây là kiểm tra tính nhất quán, chưa đo xác suất lấy được mục tiêu. Còn phải đối chiếu dữ liệu, kiểm tra các lối lên đồ và chạy hồi quy trên sản phẩm đã gộp.

- [#48](https://github.com/khoa412729/Rift-suite/pull/48) đã gộp ở `28aa87d`. Kiểm tiếp dữ liệu người chơi nhập vào Strat cho thấy một dòng sửa tay từng làm đổi ngày của cả bảng. Nay giữ ngày theo dòng, không suy tên từ mã Tencent lạ, bỏ bảng thiếu người để ghép đường. Bảng chỉ có một đường lạ cho tướng, tỉ lệ chọn 0% hay cấm 100% đều phải cho kết quả hữu hạn.
- Hoàn tác sau mở tệp nay lấy lại cả trận lẫn dữ liệu của trận. Khi hết chỗ lưu, app báo cho người chơi và giữ lượt mới nhất nếu tải lại trong cùng thẻ. Khi gặp định dạng mới hơn thì không ghi đè lên máy. Vẫn cần lưu ra tệp trước khi đóng thẻ nếu trình duyệt chặn ghi.
- Thêm tướng theo 144 mẫu ở cả năm vị trí từng có 177/720 bộ sai quy tắc, nay còn 0. Lần lượt bỏ 112 món không phải món khởi đầu trên 207 bộ, số trường hợp mất món nhiệm vụ giảm từ 39/23.184 xuống 0. Nhập lại được 207/207 bộ gốc. Các phép thử này chỉ kiểm tra ô đồ, nhóm đồ, món nhiệm vụ và Trừng Phạt.
- [#49](https://github.com/khoa412729/Rift-suite/pull/49) đã gộp ở `7324abd`. Khi kiểm trang bị, phát hiện Lab dùng lại bộ cũ cả khi đổi danh sách món hoặc giới hạn số lần đổi. Lúc chỉ giữ món đầu, lệnh lấy món lõi không tìm thấy lại lấy nhầm món cuối. Nay giữ thứ tự đã tính. Trong 148 câu của 24 cặp có bộ đỡ đòn, 121 thứ tự đổi, 27 giữ nguyên, tập món, giày, phép và kết quả chấm từng câu không đổi (144/148). Khi đã đủ đồ và có giảm hồi máu thì không đề nghị thêm món giảm hồi máu nữa.
- Khi nêu lý do mua, bỏ qua việc tính lại cả nhóm hiệu ứng không có trên món. Kiểm riêng tối ưu này cho kết quả từng câu như cũ trên cả 1.367 câu. Nay phân biệt xuyên kháng phép, xuyên giáp và giảm giáp theo cơ chế Lab đã dùng. Trước đó có 110 ghi chú xuyên kháng phép chỉ nói hạ nhanh và 16 ghi chú Rìu Đen gọi giảm giáp là xuyên giáp.
- Yi Lab từng thiếu đồng đội đường Baron ở 4/1.863 đội hình thử đồ, trong đó hai đội hình dùng để chấm Galio giữa trước đỡ đòn và Ornn hỗ trợ trước khống chế. Bổ sung tướng dự phòng, đủ mười người khác nhau ở cả 1.863 trận. Hai câu đó giữ kết quả cũ. Không thay đáp án hay ngưỡng.
- [#50](https://github.com/khoa412729/Rift-suite/pull/50) đã gộp ở `29307b1`. Thử từng biến độc lập ở bước Cấm và Chọn cho thấy khi tắt trọng số thắng, chỉ đổi 50,99% thành 51,01% vẫn có thể tăng 0,4 điểm. Nay thưởng dần trong một điểm phần trăm qua mốc cũ và áp dụng trọng số cả ở bước Cấm. Đây là quy tắc làm trơn điểm, chưa phải ước lượng xác suất thắng.
- Khi chấm khả năng trị đỡ đòn, cùng 150 sát thương chuẩn lên hình nộm 3.000 máu mà viết thành 5% máu tối đa thì được tính hai lần. Đã trừ phần giao nhau và khớp lại trọng số trên 389 cặp. Trong 100 lượt chọn đủ đội hình (hạt giống 490619–490718), ở nhóm năm lựa chọn đầu từng có 19 câu gộp nhầm sát thương chuẩn với sát thương theo máu. Chạy lại còn 0. Điểm vẫn xét toàn nhóm, câu chỉ nêu ví dụ cùng cơ chế. Đội hình chưa đủ thì nêu giới hạn đó.
- [Jayce](https://wiki.leagueoflegends.com/en-us/WR:Jayce) đổi dạng được từ cấp 1 và không thể tăng bậc chiêu cuối. [Riot 2.6](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-2-6/) ghi năm bậc chiêu cơ bản. Đề cũ bắt mọi tướng tăng chiêu cuối ở cấp 5. Giữ kiểm tra đó cho 143 tướng, khóa năm cấp đầu của Jayce theo chiêu tăng được. Đây là sửa kỳ vọng sai có căn cứ. Không thay sàn điểm.
- Thử thay ngày bảng 30 lần, tính lại vai trò Vayne đường Rồng và thu hồi bộ nhớ bằng Node `--expose-gc`. Bộ nhớ heap cuối thử nghiệm giảm từ khoảng 74 MiB xuống 10 MiB khi không còn giữ bảng cũ bằng tham chiếu mạnh. Chưa đo RAM trên điện thoại.

**Đo lại tương tác** bằng `node lab/bench.mjs` đã có đầu ra trực tiếp. Thứ hạng là tỉ phần đối thủ so sánh bị xếp thấp hơn, không phải tỉ lệ đoán trúng lựa chọn đầu tiên. Các nhãn do dự án tuyển chọn, nhóm cất riêng cũng đã được dùng để kiểm hồi quy qua nhiều phiên bản.

| Thước đo | #47 | Sau sửa điểm và khớp lại |
|---|---:|---:|
| 500 cặp khắc chế, thứ hạng | 0,6981 | 0,6964 |
| 500 cặp, đúng chiều | 367/500 | 371/500 |
| 111 cặp cất riêng, thứ hạng | 0,6455 | 0,6478 |
| 111 cặp cất riêng, đúng chiều | 73/111 | 75/111 |
| 216 chiều phối hợp, thứ hạng | 0,7290 | 0,7290 |

`node lab/fit.mjs` đo chéo trên chênh lệch trực tiếp trước khi trừ mức thường của từng tướng. Thứ hạng 0,730 xuống 0,727, đúng chiều 0,757 xuống 0,751. Hai phép đo trả lời hai câu khác nhau. Kết quả có tăng có giảm, chưa đủ để kết luận thắng nhiều trận hơn.

### Cập nhật và thao tác trên màn hình nhỏ

- [#51](https://github.com/khoa412729/Rift-suite/pull/51) đã gộp ở `f368019`. Phát hiện dòng đổi hệ số phép sang công vẫn có thể thay số phép trong Core. Nay Lab giữ nguyên khi hai vế khác đơn vị hoặc có nhiều cách đọc. Không suy hướng tăng giảm từ riêng dòng lỗi. Bỏ ngày không có thật cả khi đưa vào dữ liệu gốc, chặn tiêu đề chỉ tên League of Legends mà thiếu tên Tốc Chiến, kiểm số và loại trùng phiên bản khi phục hồi. Tiêu đề chung không chứng minh trò chơi hay nguồn. Nên kiểm lại phần xem trước với thông báo của Riot.
- Gõ tiếng Việt, Enter lúc còn ghép chữ từng chốt tướng. Ở 802×293 thanh dưới che nhiệm vụ của trận mẫu. Sau khi thu khoảng đệm, mép dưới nhiệm vụ ở 235 px, thanh điều hướng bắt đầu ở 250 px. Ở 320×568 nút Rồng nhỏ nhất tăng từ 34 lên 42 px.
- Thử riêng phần sửa Strat bằng Chromium cắt mạng. Cả 7 khung từ 320×568 tới 1366×768 qua năm bước, ghi vắng mặt, tải lại, xuất rồi nhập tệp, hủy cập nhật, không thấy lỗi JavaScript hay gọi mạng tự động. Một lượt mỗi khung điện thoại chuẩn cho trung vị mở tệp 1.602 → 1.911 ms, Cấm 100 → 100, Chọn 669 → 514, Sẵn sàng 1.497 → 1.204, Trong trận 200 → 239. Máy chạy nhiều việc cùng lúc, không suy ra tốc độ trên máy thật. Thẻ nhiệm vụ mẫu có 34 cụm chữ, phần Ghi nhớ 124. Chưa đo người chơi hiểu và quyết định được gì trong 30–60 giây.

### Nguồn và độ phủ của dữ liệu

[#52](https://github.com/khoa412729/Rift-suite/pull/52) đã gộp ở `b380e58`. Chạy `node lab/exam/audit-core.mjs --details` tại thư mục gốc. Cần có mốc `64d91ff` ở nhánh lưu trữ để so với số cũ. Lệnh chỉ đọc, không tải ảnh hay gọi mạng. Bảng nguồn, cách so, sai số làm tròn và các mâu thuẫn đã xác minh nằm trong [Core](../core/README.md).

| Phần | Kết quả ở bản 7.3i | Giới hạn và ảnh hưởng |
|---|---|---|
| Chỉ số 144 tướng, 120 dùng năng lượng | 957/960 dãy trùng số cũ đã áp 7.3h/i. Ba dãy giáp và kháng phép của Nidalee, Ryze giữ số của Riot. Tốc đánh khớp 140/141 trước sửa, 141/141 sau sửa | Chưa có Hwei, Rek'Sai, Sylas trong bảng so tốc đánh. Xayah có hai số tăng trưởng trong cùng bài, giữ số ở mục tướng |
| Nội tại và 576 chiêu | 572 hồi theo thời gian, 4 theo điều kiện. Tầm chủ động có 322 số, 168 ước lượng, 86 để trống. Nội tại Katarina còn một tầm ước lượng | Trong 86 chiêu, 71 không cần tầm, 15 thiếu. Ở mốc đầu, 443/447 cặp số hồi so được trùng hai đầu dãy bậc. Không suy ra thời lượng, điều kiện hay số lần trúng từ đó |
| 118 món, 48 thành phần, 11 dạng nâng cấp | 597/597 trường giá và chỉ số tĩnh so được khớp. Khớp 109 công thức, thiếu nguồn so cho Mejai's Soulstealer | Chưa xác nhận thứ tự nhân hiệu ứng. 14 món ngoài bộ và nhóm thay, trong đó Phantom Dancer, Stormsurge vẫn có thể được chọn khi dẫn trước |
| 52 ngọc, 9 phép | 19/19 thời gian hồi của ngọc so được khớp. Phép có số hồi từ 0 lên 9/9 | Có 20 ngọc ngoài bộ gốc và phụ. Luật tình huống còn có thể chọn Perseverance, Demolish và phép Thanh Tẩy. Có số hồi chưa có nghĩa là Lab mô phỏng khi nào dùng được |
| Bản đồ | 35/36 mốc trùng ghi chép trong game. Giữ Cua Kỳ Cục ở giây 90 theo Riot 7.3 | Không cộng 20 vàng mỗi bãi sau mốc Trừng Phạt cuối vào thu nhập khi chưa xác nhận sau 7.3f. Hệ số máu cộng thêm khi đốt quái: ảnh ghi 4%, bài 7.3 cũ ghi 3% |
| Đường, cặp tướng | 207 bộ. 185 có số Tencent Cao Thủ trở lên ngày 27/12, 5 ở bảng khác, 17 thiếu. 500 cặp khắc chế, 108 cặp phối hợp không trùng | 859 nhãn, 144 dòng nhịp độ và 290 tình huống đi đường vẫn do người viết. Không có mẫu trận độc lập để suy ra hiệu quả thắng |

- Sửa tốc đánh Graves theo bảng Riot 7.3, từ 0,805–1,011 thành 0,7–0,906. Phép thử cũ đòi mọi tướng có trên 3% cộng thêm lúc đầu. Giữ nguyên cho 143 tướng, kiểm chính xác hệ số, hai đầu tốc đánh và đòn trúng đủ bốn viên cho Graves. Xóa nhãn tăng tiến lặp của Nasus. Hai phần sát thương giống nhau của chiêu 1 Lee Sin ứng với hai lượt, giữ cả hai.
- Đọc lại 9 phép, tách hồi lượt Trừng Phạt khỏi hồi giữa hai lần dùng và cộng dồn tài nguyên. Khớp lại trên 389 cặp cho cùng trọng số như #51. Đúng chiều còn 370/500, nhóm cất riêng 75/111. Giữ sửa theo nguồn.
- Còn ước lượng chia đôi sát thương chuẩn của Gwen, Rek'Sai và Vel'Koz, dấu hỏi ở Catalyst of Aeons và Fleet Footwork. Chưa phát hiện số từ bản PC qua các phép đối chiếu này. Chưa thể loại trừ trên mọi chi tiết.

### Quyết định khi thiếu người và tranh mục tiêu

- [#53](https://github.com/khoa412729/Rift-suite/pull/53) đã gộp ở `ea3b64a`. Tám ca mới về địa hình, giờ, người có mặt và lời dặn trái nhau đều tái hiện được lỗi trước khi sửa. Đổi riêng giờ Rồng và Sứ Giả sang phút 7 thì cả lời nhắc cuối trận phải đổi. Nếu lệch giờ thì bỏ luật đổi chéo áp dụng cho cùng thời điểm.
- Khi địa hình có lợi như nhau, không chọn bên ta vì được xét trước. Cảnh báo vào hang giờ theo khống chế nhiều mục tiêu của chiêu cuối trong Core, kể cả Fizz. Việc cắm Mắt Kiểm Soát xét cơ chế tiếp cận ẩn mình theo [Riot 3.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-3-2/).
- Khi đã phải chờ, rút hay đổi mục tiêu, bỏ lệnh tranh Rồng xung đột. Trong mẫu Maokai hỗ trợ, hai bên còn bốn người, Lab đã kết luận chờ Sylas nhưng Strat vẫn dặn mở vào Karma. Nay nói cách thoát nếu bị ép, không chỉ đích để lao vào. Không khuyên tiêu Trừng Phạt lúc vào hang khi chưa biết số lượt. Không nêu ngưỡng lấy Baron từ hai người đi rừng.
- Sức đánh Baron là so sánh tương đối với đội thường gặp. Hai hoặc ba người địch vắng chỉ là mốc kinh nghiệm. Chưa biết máu hiện tại, thời gian hồi sinh, vị trí, tầm nhìn và số lượt phép. Chưa có cơ sở dự đoán bao nhiêu giây hạ xong hay chắc chắn lấy được mục tiêu.

### Đội hình thiếu và trang bị đã mua

- [#54](https://github.com/khoa412729/Rift-suite/pull/54) đã gộp ở `89dc7e6`. Khi chưa biết hai đường cuối, Lab từng bù trùng tướng ở 12.911/113.643 lượt. Thử bỏ từng người để giải thích món, có 2.170/55.890 lượt trùng tướng và 1.348 lượt đưa chính người vừa bỏ trở lại. Hai nhóm có thể giao nhau. Sau sửa giữ đủ mười người khác nhau trên 169.533 lượt này. Cấm một tướng cũng loại họ khỏi các chỗ trống của trận.
- Thử bảng giả lệch tới mức 61 đội mẫu đều chỉ có cùng năm tướng, sau đó cấm cả năm. Nếu không chọn lại người bị cấm mà vẫn tính trên đội rỗng, điểm thành `NaN`. Nay dùng tướng khác có số liệu ở đường đó. Khi không còn một đối thủ hợp lệ nào, dừng phép so và giữ bộ gốc. Với mười lượt cấm và bốn đồng đội, thử lại cả Sẵn sàng và Trong trận, bộ có đủ sáu ô và không có số vô hạn hay `NaN`.
- Khi đổi ba món đầu của hỗ trợ, một phép tính cho Lulu từng ra 0,05028 khi dùng lại kết quả cũ và 0,04889 khi tính mới. Nay hai cách khớp. Thử riêng hàm xếp đồ Trong trận ở 156.266 lượt trên 1.367 bộ, với từng món mua và bốn tình huống giảm hồi máu. Số lượt thiếu ô từ 50 về 0, trùng giảm hồi máu từ 24 về 0, loại món đã có lý do dù còn món chưa có lý do từ 4.733 về 0. Nếu hỗ trợ đã mua năm món thường, giữ cả năm và dành ô cuối cho giày.

### Mục tiêu và thời điểm giao tranh

- [#55](https://github.com/khoa412729/Rift-suite/pull/55) đã gộp ở `2670324`. Thử 400 trận từ `randomMatch(81600…81999, {roles:true})`, đối chiếu việc cần làm, mũi tên và người đứng đầu danh sách. Ở bản #53, bảy trận dặn đánh người gần nhất nhưng lại xếp tuyến sau lên đầu. Ví dụ Aatrox phải vượt Sett và Maokai để đánh Aurelion Sol. Nay Lab xếp người trong tầm trước. 37 trận ghi thiếu chiêu cơ động hoặc tự vệ khi chỉ dựa vào nhãn của Aurelion Sol, Mel, Teemo, Ziggs. Nay nêu chiêu đọc từ Core. Thử lại cùng mẫu với phần sửa này và #54, cả hai nhóm còn 0. Ưu tiên chặn người áp sát chủ lực có thể khác người cần cấu rỉa.
- Cùng mẫu trên, bỏ lần lượt một người mỗi bên theo vị trí trong đội. 58 trận cần chờ vì bên ta mất người quan trọng hơn. Trước #54, 9 trận vẫn giao mình mở, 12 trận vẫn bảo vào sau người mở. Một câu chờ Diana lao vào là phản công hợp lệ. Sau sửa, 14 dòng còn chữ “lao vào” đều dặn **không** dùng chiêu thoát thân để lao vào. Kiểm tra bằng từ khóa riêng lẻ sẽ chấm nhầm.
- Thử 8.820 cặp cùng đường có bộ đồ và 15.655 kèo hai người mỗi bên, lấy mỗi cặp đường Rồng và hỗ trợ đối chiếu với mỗi cặp thứ 53, bỏ người trùng. Đổi bên cho điểm đối nhau và đảo vị trí hai người cùng đường giữ đúng điểm ở cả 24.475 lượt. Có 2.165 lượt cần xem kỹ vì lợi thế ngắn hoặc đứt quãng. Chẳng hạn Aatrox gặp Cho'Gath chỉ hơn ở cấp 3–4 nhưng từng được khuyên đánh từ cấp 3. Đã giới hạn câu theo các mốc. Có 3.952 lượt đổi cách nói, không đổi dải điểm. Kiểm thêm cả 81 dải có thể với tên dài.
- Các mốc dựa vào nhịp độ viết tay. Khắc chế mạnh còn được ép đúng chiều ở cấp 3 hoặc trang bị đầu theo quy tắc đã phê duyệt. Không lấy việc trùng khớp ở chính các mốc này làm bằng chứng độc lập về độ chính xác của khắc chế.

### Thời gian của chiêu và khả năng ngắt chiêu

- [#56](https://github.com/khoa412729/Rift-suite/pull/56) đã gộp ở `7a32df8`. [Riot 4.3d](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-4-3d/) cho Janna di chuyển sau khi tung Gió Mùa. Hai bảng và bài thử cũ vẫn coi Janna phải đứng vận. Sửa cả hai nơi, giữ kiểm Samira và Aurelion Sol, thêm Katarina và kiểm không ngắt được Gió Mùa. Trong 143 đối thủ, 79 từng được tính lợi thế ngắt chiêu sai trong Lab, 94 được ghép với chiêu này trong phần đối đáp. Sau sửa đều còn 0. Đối chiếu cả câu thực sự hiện cho Alistar và Janna.
- Số giây để tích lại một lượt từng chỉ đúng ở 1/6 dãy so được. Đã sửa Amumu, Caitlyn, Milio, Vel'Koz, Vi theo ghi chép trong game và [Riot 7.2d](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2d/). Cả sáu dãy nay trùng hai đầu. Chưa mô phỏng chính xác thời điểm bấm lần thứ hai.
- Mở rộng phép đối chiếu theo bậc ở Yi Lab. Trong 1.643 hàng trích được, so hai đầu của 1.473 hàng. Bỏ riêng 23 hàng đổi dạng và 147 hàng chưa ghép được đơn vị hoặc hiệu ứng tương đương. Chênh từ 276 hàng ở #47 xuống 271 ở đây. Chênh số là đầu mối để đọc lại nguồn, không tự động tính là dữ liệu sai.
- Khi khớp lại 389 cặp, trọng số ngắt chiêu đổi 1,43 → 1,71. Trên 500 cặp, thứ hạng 0,6953, đúng chiều 364. Trên 111 cặp cất riêng, thứ hạng 0,6486, đúng chiều 74. Giữ sửa có nguồn dù số đúng chiều giảm. Bài bù đội đạt 248/368 so với 156/368 khi chọn không xét đội hình.

### Chỉ số chiến đấu và quyết định lên đồ

[#57](https://github.com/khoa412729/Rift-suite/pull/57) đã gộp ở `bd34470`. Đợt đối chiếu tiếp theo ghép thay đổi Core với phép tính sử dụng đúng từng trường. Sửa riêng dữ kiện mà còn dùng công thức cũ từng làm mất điểm ở cả trang bị lẫn bù đội. Các nguồn và phần chưa chắc chắn ghi ở [Core](../core/README.md).

- Tách điểm gốc với hệ số khi hai số tình cờ bằng nhau ở bậc đầu. Sửa hồi máu Warwick, tách sát thương khỏi hồi máu của Ekko, bổ sung sát thương Norra và mức làm chậm theo bậc. Dãy số chiêu khác hàng gốc còn 260/1.473 sau khi ghép. Hai đầu dãy giống nhau chưa xác nhận hai công thức có cùng nghĩa.
- Bỏ 900 năng lượng mặc định cho mọi tướng. Dùng dãy của từng người và phân biệt tổng với phần cộng thêm. Tính nội tại tăng kháng trước khi bật chiêu. Kháng cần đánh trúng tướng không làm người đó bền hơn trên đường lao vào. Tách 25% tỉ lệ chí mạng và 30 điểm phần trăm sát thương chí mạng của Vô Cực Kiếm, trước đây bị cộng thành 55% tỉ lệ chí mạng.
- Phân biệt hồi máu cho mình và cho đồng đội, lá chắn và hồi máu, điều kiện và mức giảm hồi máu, loại sát thương, tầm đánh và điều kiện chống lá chắn. Thời gian duy trì, tỉ lệ dồn sát thương, số cộng dồn, phần tác dụng khi trao cho đồng đội và khoảng chênh đủ để đảo món vẫn là ước lượng. Khi cặp món có chênh lệch rất nhỏ, giữ thứ tự cũ. Khi nhiều địch áp sát, ưu tiên chống dồn nếu tác dụng riêng và tổng giá trị đều vượt nửa bậc mua.
- 254/254 kiểm tra Core, Lab và tích hợp `app/tests/lab.test.mjs`. Khớp lại trên 389 cặp. Đúng chiều 362/500 và 72/111, thứ hạng 0,6968 và 0,6478. Phối hợp 0,7286. Bù đội 244/368 so với 164 khi ẩn đồng đội.
- Bước này đạt 1.338/1.367. So với #47, 433 câu đổi ít nhất một phần kết quả, 175 đổi tập món tính cả giày, 67 đổi phép. Tám câu chuyển sang đạt và ba câu ngược lại. Hai trường hợp Ekko và một Twisted Fate gặp nhiều đỡ đòn ưu tiên khả năng sống trước xuyên phép. Cần kiểm riêng đánh đổi này. Chưa lấy điểm cao nhất làm mốc nghiệm thu.

### Kiểm lại trên các ca hồi quy trước khi gộp

- Lượt CI [52747583014](https://github.com/khoa412729/Rift-suite/actions/runs/52747583014) chưa đạt. Hai nhóm kiểm tra phát hiện D05, lựa chọn của Yuumi và Aatrox 16–17. Bảng đếm trang bị yêu cầu ghi lại cả số tăng. Không bỏ câu hỏi hay giảm sàn. Đã tái hiện cục bộ và sửa nguyên nhân.
- Sát thương chuẩn và theo máu đã góp vào tốc độ hạ mục tiêu bền. Nếu lợi thế riêng chỉ nói về những người trong chính nhóm đỡ đòn ấy, giữ điểm lớn hơn thay vì cộng đủ lần nữa. Kiểm thêm hai đội khác trên 207 cặp tướng và đường. Các tình huống xếp hạng cũ đều đạt.
- Tính nội tại Jhin theo Riot 7.3 và 7.3b. Kể cả tốc đánh nhận từ đồng đội cũng chuyển thành sức mạnh công kích. Giờ dùng chiêu đã được đánh dấu không đánh thường (`noaa`) làm giảm số đòn có thể đánh. Cả hai trường hợp Yuumi bám người đánh gần khi an toàn và người đánh xa khi địch nhiều khống chế đều đạt. Ở đội khống chế, chênh lệch lợi ích ước lượng chỉ 0,590 so với 0,586. Không thể coi đây là lựa chọn chắc chắn hơn trong trận thật. Cần kiểm thêm các chiêu thay đòn đánh nhưng vẫn gây hiệu ứng trên đòn đánh.
- Khi quyết định thứ tự mua, hai vị trí có cùng sát thương dùng hạng trung bình. Hai vị trí của Aatrox cùng ở 97 và 98 trên thang bắt đầu từ 0, lấy 97,5/207 thay cho 97/207 nên không bị xếp nhầm thành đỡ đòn. Không đổi ngưỡng 0,47.
- Tách thời gian choáng, làm chậm và bị hất. Phần hất không giải được vẫn còn khi giải phần choáng kéo dài hơn. Trong 143 cặp đồng đội của người cần hất tung để dùng chiêu cuối, nhận diện 45 thay vì 42 cặp có hất hoặc đẩy. Bỏ 50 nhãn nối từ khống chế diện rộng chung chưa kiểm điều kiện, trong đó 24 từng cộng cả hai lần.
- Sau ghép, 18 kiểm tra tập trung đạt. So với #47, 446/1.367 câu trang bị đổi kết quả được trả về, 202 chỉ đổi thứ tự, 186 đổi tập món hoặc giày, 63 đổi phép. Chuyển sang đạt 6 câu, chuyển sang trượt 3 câu, tổng 1.336. Nâng sàn đấu sĩ 171 → 172, cận chiến chí mạng 42 → 44, giữ 19 nhóm kia. Không giữ 1.338 bằng cách bỏ qua thời gian khống chế. Đúng chiều 363/500 và 73/111, thứ hạng 0,6977 và 0,6504, phối hợp 0,7250. Bù đội 243/368 so với 164 khi ẩn đồng đội. Đây là kết quả trung gian trong đợt kiểm toán.

### Kiểm tra lại lựa chọn phòng thủ và câu đang hiện

- Lượt CI [52749906861](https://github.com/khoa412729/Rift-suite/actions/runs/52749906861) còn phát hiện lỗi ở bài Master Yi, Yuumi, Urgot, Darius và hai câu dài. Đã chạy lại 15 kiểm tra tập trung và 58 kiểm tra Core, hệ số và thời gian khống chế. Cả hai lượt đạt.
- Khi choáng chồng với hất tung, xếp ưu tiên bằng thời gian có thể gỡ sau kháng hiệu ứng. Hai món thủ giảm giá trị gần như nhau thì ưu tiên giữ món còn giúp gây sát thương. Thử riêng 486 trường hợp đấu sĩ và người đánh gần. Kết quả đổi trong 49 trường hợp trên tám tướng, không đổi điểm trang bị ở bước này.
- Ở đội đã đủ người, khi tổng giá trị chưa đủ tách khỏi dao động, thử riêng lợi ích của giày và món phòng thủ cùng công dụng. Bỏ hẳn từng đối thủ rồi so với 61 đội cùng thiếu đường đó. Chỉ xét tiếp nếu món mới vẫn có lợi, công dụng riêng và phần phòng thủ gộp đều tăng. Khi đổi giày, còn yêu cầu chênh lệch giữa hai đôi vẫn dương. Không dùng tên tướng để quyết định.
- Bản chỉ xét riêng hiệu ứng đạt 1.341 nhưng đổi thêm 101 đôi giày trước đội đỡ đòn. Kiểm bốn người còn lại chỉ giữ 64 lượt. Trong 132 ca đối chứng ngoài đề, 6/12 vai chuyển sang Giày Thủy Ngân ở đội gốc sau siết điều kiện. Thay Galio bằng Shen còn 0, thay Ornn bằng Rumble thành 12. Khi bỏ Sion, hai lựa chọn của Ekko từng giúp tăng điểm không còn lợi thế đủ rõ.
- Urgot không đánh thường trong lúc xả đạn nhưng chiêu vẫn kích hoạt nội tại và hiệu ứng trên đòn. Thời gian hồi từng chân giảm theo cấp nên kiểm đúng chiều giảm, khóa hai đầu 15 và 2 giây, tiếp tục kiểm mọi giá trị tăng như cũ. Nhịp giữa trận vẫn là ước lượng. Với Yuumi, nếu hai người cùng lao vào, nêu đích dùng lá chắn trước. Bỏ câu mở giao tranh trùng, rút hai mẫu 26 và 145 chữ xuống 21 và 132.
- So với #47, 524/1.367 câu đổi kết quả, 195 chỉ đổi thứ tự, 272 đổi tập món hoặc giày, 65 đổi phép. Chín câu chuyển sang đạt, ba chuyển ngược, còn 28. Nâng sàn cận chiến chí mạng từ 44 lên 47. Tổng 1.339, không đổi đáp án. Đúng chiều 363/500 và 73/111, thứ hạng 0,6977 và 0,6504. Phối hợp 0,7250. Bù đội 244/368 so với 163 khi ẩn đồng đội.

- Lượt [52754463809](https://github.com/khoa412729/Rift-suite/actions/runs/52754463809) chỉ còn một lỗi dùng từ nói ở câu nhắc Yuumi. Đã chuyển sang văn viết, qua cả bốn bài kiểm câu chữ, giữ giới hạn độ dài.

### Bộ nhớ khi thử trang bị qua nhiều trận

- Lab từng giữ một bản số liệu địch cho mỗi tướng người chơi thử, dù các chỉ số và khống chế đó giống nhau. Nay dùng chung theo tướng địch, đường và bản dữ liệu. Các bộ chỉ số tạm khi thử từng cách hỗ trợ đồng đội chỉ tồn tại trong lượt so. Thử xóa chiêu cuối Nautilus ở bản cập nhật không làm mất chiêu ở đội mẫu.
- Đo hai lần chạy riêng trên Node 24, đọc vùng nhớ JavaScript sau khi thu gom rác. Với 144 tướng × 61 đội thường gặp, số bản địch từ 22.100 còn 180, bộ nhớ từ 122,14 còn 11,75 MiB, thời gian CPU từ 19,97 còn 1,68 giây. Với 500 trận đủ người (`randomDraft` số 1–500 rồi `makeBuild`), bộ nhớ từ 483,88 còn 68,78 MiB, thời gian CPU từ 84,04 còn 71,57 giây. Các số liệu so đội và kết quả trang bị lưu ra trùng từng byte giữa hai bản thử. Đây là phép đo riêng thay đổi bộ nhớ, chưa đo trên điện thoại thật.

### Nhiệm vụ hỗ trợ và lý do đổi trang bị

- Thử cả 144 tướng ở hỗ trợ, năm đội hình cực đoan và ba thế trận, tổng cộng 2.160 bộ. Khi đỡ đòn mượn bộ khác, trang bị chống chịu có thể đẩy món nhiệm vụ khỏi đầu danh sách. Gặp đội áp sát với Dr. Mundo và đội phép với Rammus, Sion, Volibear, cả bốn sai thứ tự lúc ngang thế, tám bộ lúc hơn hoặc thua mất hẳn nhiệm vụ. Sửa quy tắc xếp món giữ đúng cả 12, 2.148 bộ khác giữ nguyên. Sau khi bán nhiệm vụ, người chơi đã có giày và bốn món nay ghi được món thứ sáu rồi tải lại. Đã thử trên Chromium 360×616. Giày được nhận theo loại, vẫn là giày khi tốc chạy không còn 45.
- Trước khi nêu tên địch, Lab kiểm tra người đó có cơ chế tương ứng và làm giá trị của hiệu ứng tăng. Trong đề trang bị, số tên gán sai về khống chế, giảm hồi, phá khiên và áp sát từ 11/1.426 còn 0/1.416. Đổi tên và lý do không làm đổi điểm 1.339/1.367. Kiểm thêm hai trận đủ người và một trận mới thấy ba địch cho mỗi cặp tướng và đường. Đối chiếu 1.863 bộ ở ba thế trận không còn lỗi cấu trúc. Trong đó có đội hình Ezreal giữa, không đối thủ nào làm hồi sinh đáng hơn khi xét riêng từng người. Bỏ lời gán cho Master Yi cũng giúp giữ món tấn công khi đang dẫn. Tên nêu trong lời khuyên là ví dụ về nguồn tác động, không xác định ai gây nhiều sát thương nhất.

### Cấm chọn, bản cập nhật và vòng rừng đầu

- Khi tỉ lệ chọn vượt số trận còn lại sau cấm, Lab chặn tần suất ở 100% và giảm trọng số theo phần lượt chọn khả dĩ. Đây là quy tắc phòng dữ liệu mâu thuẫn. Giữ nguyên số người dùng nhập. Với Rammus rừng, thắng 55%, chọn 5%, cấm 99,99%, điểm cấm từ khoảng 31.258 xuống 8,1242. Ở 100% cấm vẫn là 8 và không gán lý do khắc chế nếu phần đó bằng 0. Đối chiếu 212 cấu hình gồm năm đường và 207 cặp tướng với đường, cả 29.269 dòng của bảng mặc định giữ nguyên.
- Một đường rỗng không làm mất rủi ro bị khắc chế ở đường khác. Khi không có lượt chọn làm mốc, không tự tạo đội chuẩn để đổi trang bị, không kết luận nhanh hay chậm hơn trung bình khi đánh Baron. Đọc được thay đổi nhỏ như hồi chiêu 12,5 lên 13 giây khi số cũ khớp chính xác và chỉ có một chỗ phù hợp. Nếu chỉ đổi bậc giữa trong dãy lưu hai đầu, vẫn phải xem lại bằng tay.
- Dọn rừng cấp 1–4 dùng thứ tự học ba chiêu cơ bản. Khi thay riêng chi phí của chiêu cuối giả định từ 10 lên 100, trước sửa có 69 tướng đổi quyết định Bùa Xanh, sau sửa không còn. Thử các mức chi phí với chiêu cuối thật không làm đổi kết quả ở cả hai bản. Với 51 bộ rừng, 7 bộ cần đi Bùa Xanh trước theo mô hình 45 giây cho nửa vòng. Nếu là 40 hay 50 giây thì còn 4 hoặc lên 10. Nếu bỏ riêng 4 năng lượng hồi mỗi giây của Trừng Phạt thì lên 27. Nguồn cũ 3.2 và 3.5 được ghi ngay ở Core.

### Bàn giao đợt kiểm toán ngày 30/12/2026

Mốc sản phẩm là [#61](https://github.com/khoa412729/Rift-suite/pull/61), `118aa5a`. Chủ dự án yêu cầu tạm dừng gần mốc ba giờ. Giữ nguyên bốn phần và một file HTML offline. Chưa tiếp tục chặng 8. Không xuất bản lại Rift Strat AI.

| Phép đo | #47 | #61 |
|---|---:|---:|
| HTML dựng lại, byte | 2.596.814 | 2.631.524 |
| Core, Lab và Yi Lab | 200/200 | 297/297 |
| Kiểm thử ứng dụng | 432/432 | 292/292 và 200/200 |
| Trình duyệt | 75/75 ở từng chế độ sau chạy lại | 86/86 Chrome trên CI |
| Trang bị | 1.333/1.367 | 1.339/1.367 |
| Yi, Yuumi, giao tranh | 42/42, 28/28, 79/79 | 42/42, 28/28, 79/79 |
| Trong trận, Yi và Yuumi | 33/33, 29/29 | 33/33, 29/29 |
| Khắc chế, đúng chiều và thứ hạng | 367/500 và 0,6981 | 363/500 và 0,6977 |
| Nhóm giữ riêng | 73/111 và 0,6455 | 73/111 và 0,6504 |
| Phối hợp, 108 cặp hai chiều | 0,7290 | 0,7250 |

Ở #47, chạy riêng trình duyệt còn 3 ca lỗi với headless shell và 11 với Chromium. Chạy lại từng ca đều qua, giữ giới hạn 5 giây. Số #61 lấy từ CI sau gộp, gồm cả kiểm thử màn hình dùng dữ liệu giả của quy trình sẵn có. Hai môi trường khác nhau. So trực tiếp bằng `node lab/bench.mjs` cho thấy chiều khắc chế và thứ hạng phối hợp giảm. Thước đo này dựa vào danh sách của dự án. Không dùng nó để hứa hẹn tỉ lệ thắng.

**Cách kiểm lại.** Chạy `node lab/exam/lineups.mjs --rows` để lưu kết quả mỗi trận ra đầu ra chuẩn và nhận tổng hợp ở đầu ra lỗi. Thử 207 cặp có bộ riêng với năm đội cực đoan và 513 cặp trái đường với một đội mỗi cặp. Mỗi trận có bảy lần thay đổi trạng thái. Kiểm tra tướng đã lấy, thứ tự nhập, trang bị, ngọc, phép, tăng chiêu, người vắng, mua đủ đồ và kế hoạch không bị sửa khi vào trận. Lượt thử ở #47 thấy 13 trận sai cấp của Jayce, hai bộ trong trận mất nhiệm vụ hỗ trợ và 1.548/1.548 ca còn nêu người vắng ở lời khuyên về đối thủ mạnh. Khi đọc lại kết quả, loại các báo động nhầm do khối trống hợp lệ hoặc tên Infinity Edge, Infinity Orb. Thử hình thức và phản ứng với đầu vào không xác nhận phương án tối ưu. Không dùng các đội trong đề trang bị làm đáp án.

**Mức tin cậy.** Cao với khả năng dựng lại tệp, cấu trúc bộ đồ và các lỗi đã có ca tái hiện. Trung bình với số liệu có nguồn cùng phiên bản, điều chỉnh theo đội và suy luận chiến thuật. Thấp với thời gian dọn rừng, ngưỡng tranh mục tiêu, hiệu quả thắng thật và khả năng đọc kịp trên máy người chơi.

**Ưu tiên khi được tiếp tục.** [#62](https://github.com/khoa412729/Rift-suite/pull/62) ở `7ec366b` chưa gộp. [CI](https://github.com/khoa412729/Rift-suite/actions/runs/52759920884) bắt hai lỗi chọn Master Yi thay Jinx để bảo vệ và bỏ bước quay lại sau mở giao tranh, cùng một câu cuối trận Aatrox lặp 50 lần. Kiểm lại cách xếp người cần bảo vệ, đồng đội tiếp ứng và mục tiêu có thể tiếp cận trước. Tiếp đó kiểm cơ chế giải khống chế, ba trường hợp chậm xuyên phép và chạy lại đủ hai chế độ trình duyệt. Giữ nguyên các kỳ vọng hiện hành. Chưa nghiệm thu toàn bộ đợt kiểm toán để sang chặng 8.

| PR | Mốc main | CI trên PR | CI sau gộp |
|---|---|---|---|
| [#48](https://github.com/khoa412729/Rift-suite/pull/48) | `28aa87d` | [52735633173](https://github.com/khoa412729/Rift-suite/actions/runs/52735633173) | [52736894523](https://github.com/khoa412729/Rift-suite/actions/runs/52736894523) |
| [#49](https://github.com/khoa412729/Rift-suite/pull/49) | `7324abd` | [52737491086](https://github.com/khoa412729/Rift-suite/actions/runs/52737491086) | [52738412311](https://github.com/khoa412729/Rift-suite/actions/runs/52738412311) |
| [#50](https://github.com/khoa412729/Rift-suite/pull/50) | `29307b1` | [52738615321](https://github.com/khoa412729/Rift-suite/actions/runs/52738615321) | [52739439155](https://github.com/khoa412729/Rift-suite/actions/runs/52739439155) |
| [#51](https://github.com/khoa412729/Rift-suite/pull/51) | `f368019` | [52739616467](https://github.com/khoa412729/Rift-suite/actions/runs/52739616467) | [52740330614](https://github.com/khoa412729/Rift-suite/actions/runs/52740330614) |
| [#52](https://github.com/khoa412729/Rift-suite/pull/52) | `b380e58` | [52740641115](https://github.com/khoa412729/Rift-suite/actions/runs/52740641115) | [52741401671](https://github.com/khoa412729/Rift-suite/actions/runs/52741401671) |
| [#53](https://github.com/khoa412729/Rift-suite/pull/53) | `ea3b64a` | [52741739676](https://github.com/khoa412729/Rift-suite/actions/runs/52741739676) | [52742476798](https://github.com/khoa412729/Rift-suite/actions/runs/52742476798) |
| [#54](https://github.com/khoa412729/Rift-suite/pull/54) | `89dc7e6` | [52742748976](https://github.com/khoa412729/Rift-suite/actions/runs/52742748976) | [52743580915](https://github.com/khoa412729/Rift-suite/actions/runs/52743580915) |
| [#55](https://github.com/khoa412729/Rift-suite/pull/55) | `2670324` | [52744359624](https://github.com/khoa412729/Rift-suite/actions/runs/52744359624) | [52745179008](https://github.com/khoa412729/Rift-suite/actions/runs/52745179008) |
| [#56](https://github.com/khoa412729/Rift-suite/pull/56) | `7a32df8` | [52745385238](https://github.com/khoa412729/Rift-suite/actions/runs/52745385238) | [52746043234](https://github.com/khoa412729/Rift-suite/actions/runs/52746043234) |
| [#57](https://github.com/khoa412729/Rift-suite/pull/57) | `bd34470` | [52746657818](https://github.com/khoa412729/Rift-suite/actions/runs/52746657818) | [52747451966](https://github.com/khoa412729/Rift-suite/actions/runs/52747451966) |
| [#58](https://github.com/khoa412729/Rift-suite/pull/58) | `0cb47b6` | [52755557763](https://github.com/khoa412729/Rift-suite/actions/runs/52755557763) | [52756401609](https://github.com/khoa412729/Rift-suite/actions/runs/52756401609) |
| [#59](https://github.com/khoa412729/Rift-suite/pull/59) | `583c14b` | [52756565624](https://github.com/khoa412729/Rift-suite/actions/runs/52756565624) | [52757452135](https://github.com/khoa412729/Rift-suite/actions/runs/52757452135) |
| [#60](https://github.com/khoa412729/Rift-suite/pull/60) | `f46e1b3` | [52757627513](https://github.com/khoa412729/Rift-suite/actions/runs/52757627513) | [52758427644](https://github.com/khoa412729/Rift-suite/actions/runs/52758427644) |
| [#61](https://github.com/khoa412729/Rift-suite/pull/61) | `118aa5a` | [52758799077](https://github.com/khoa412729/Rift-suite/actions/runs/52758799077) | [52759544336](https://github.com/khoa412729/Rift-suite/actions/runs/52759544336) |

### Đối chiếu từng câu trang bị

Số thứ tự theo `gradeGear().filter(r => !r.ok)` ở `82f870b`. Đọc theo thứ tự món lớn, bỏ qua giày và nhiệm vụ. Cột kết quả so với đề gốc. Có 9 câu chuyển sang đạt, 12 câu đổi lựa chọn vẫn chưa đạt, 13 câu chưa đạt giữ nguyên. Không thêm ngoại lệ theo tên tướng.

| Câu | Tướng và đường | Địch | Vì sao trượt và kết quả đo lại |
|---|---|---|---|
| 1 | Camille Baron | Đỡ đòn | Lab ưu tiên sống trước Galio, phần trị đỡ đòn chưa đủ để chọn Gươm Suy Vong hay Rìu Đen. Giữ Giáp Thiên Nhiên. Đề chưa xét sát thương chuẩn sẵn có. |
| 2 | Fiora Baron | Đỡ đòn | Giữ Búa Tiến Công và đồ thủ. Đòn vào điểm yếu đã gây sát thương chuẩn theo máu. Chưa rõ lợi ích đổi món. |
| 3 | Fizz giữa | Áp sát | **Đạt.** Trước đây hai món cùng bậc thì luôn chọn công. Nay lợi ích phòng thủ vượt rõ, Zhonya từ thứ tư lên thứ ba trước Trượng Hư Vô. |
| 4 | Galio giữa | Hồi máu | **Đạt.** Mức tăng ròng cũ của Quỷ Thư chỉ 0,0147. Tính lại lượng hồi, thời gian phủ và tự vệ, Quỷ Thư thay Luden ở vị trí ba. |
| 5 | Galio giữa | Đỡ đòn | Chênh Trượng Hư Vô dưới 0,01 ở mốc đầu. Lab coi Galio là tuyến trước dù lên phép, vẫn ưu tiên Zhonya. Chưa đủ bằng chứng đổi vai. |
| 6 | Janna hỗ trợ | Áp sát | Lợi thế của Iron Solari so với Chuộc Tội còn nằm trong độ dao động. Có Kiệt Sức. Cần đo thời điểm lá chắn đến tay người bị dồn. |
| 7 | Kassadin giữa | Hồi máu | **Đạt.** Chênh cũ chưa vượt dao động dù có lý do giảm hồi. Khi lượng hồi và hiệu lực giảm hồi được xét lại, Quỷ Thư lên thứ hai. |
| 8 | Kayn rừng | Đỡ đòn | Chọn Darkin, có Rìu Đen và Gươm Suy Vong trong ba món đầu. Đề đòi xuyên giáp theo bộ sát thủ ban đầu. Cần đánh giá cả lựa chọn dạng. |
| 9, 12 | Kennen Baron, giữa | Vật lý | Zhonya cùng nhóm kích hoạt với Đai Tên Lửa ở ô đầu cố định. Không mua cùng lúc. Cần so khả năng vào tầm nếu bỏ Đai. |
| 10, 13 | Kennen Baron, giữa | Đỡ đòn | Liandry hữu ích trước nhiều máu, từ thứ ba lên thứ hai. Trượng Hư Vô vẫn thứ tư. Chưa biết lúc địch thực sự tích kháng phép. |
| 11, 14 | Kennen Baron, giữa | Áp sát | Cùng xung đột như 9, 12. Chưa có bằng chứng ngưng đọng tốt hơn khả năng đổi vị trí trước những người áp sát. |
| 15 | Malphite Baron | Phép | Có Ornn nên đổi sang bộ pháp sư. Có Giày Thủy Ngân và Dây Chuyền Chữ Thập. Đề vẫn chấm theo bộ đỡ đòn. |
| 16 | Malphite Baron | Vật lý | Cũng đổi vai. Có Giày Thép Gai và Zhonya thứ ba, chưa đủ giáp theo yêu cầu dành cho đỡ đòn. |
| 17 | Malphite Baron | Thường | Nay giữ nguyên bộ phép, đã bỏ món phá lá chắn không cần thiết. Đề đếm số thay đổi so với bộ đỡ đòn. |
| 18 | Malphite Baron | Hỗn hợp | Bộ phép giữ nguyên trước hai loại sát thương. Đề vẫn yêu cầu mức phòng thủ của đỡ đòn. |
| 19 | Mel giữa | Đỡ đòn | Liandry thứ hai, giữ Kính Nhắm Ma Pháp thứ ba. Nay ưu tiên Dây Chuyền Chữ Thập, để Trượng Hư Vô thành lựa chọn đổi. Rủi ro xuyên phép muộn. |
| 20 | Miss Fortune Rồng | Thường | Khi đồng đội mở được và địch mỏng, chuyển từ chí mạng sang sát lực, thêm Kiếm Ác Xà vì Lux. Đề đếm từ bộ chí mạng. |
| 21, 22 | Olaf Baron, rừng | Đỡ đòn | Lab coi là tuyến trước. Đã bỏ Chùy Gai, còn Giày Thủy Ngân và Giáp Thiên Nhiên. Rìu Đen chỉ là phương án đổi. Cần đo lợi ích giảm giáp cho đồng đội. |
| 23 | Pantheon rừng | Hỗn hợp | **Đạt.** Trước đây chỉ có Vũ Điệu Tử Thần ngoài giày. Nay Chùy Gai thay Móng Vuốt Sterak, Giày Thép Gai giúp chống vật lý. |
| 24 | Ryze giữa | Đỡ đòn | Liandry thứ hai, giữ Quyền Trượng Thiên Thần thứ ba vì là món lõi. Trượng Hư Vô thứ tư. |
| 25 | Sett Baron | Đỡ đòn | Đã bỏ Vòng Sắt Cổ Tự, còn giày và Giáp Thiên Nhiên. Rìu Đen là phương án đổi. Đề chưa xét sát thương theo máu từ chiêu 1. |
| 26 | Swain giữa | Đỡ đòn | Liandry thứ hai, Trượng Pha Lê thứ ba. Dây Chuyền Chữ Thập đẩy Trượng Hư Vô từ thứ tư xuống thứ năm. Cần đo cái giá của việc chậm xuyên phép. |
| 27 | Veigar giữa | Đỡ đòn | Mũ và Liandry trong ba món đầu. Chọn Dây Chuyền Chữ Thập, để Trượng Hư Vô thành phương án đổi khi khó hạ tuyến trước. |
| 28, 30 | Yasuo Baron, giữa | Phép | **Đạt.** Lợi thế Giày Thủy Ngân nay vượt dao động so với Giày Cuồng Nộ. Khoảng cách khi vượt ở lần sửa đầu chỉ 0,00131, còn nhạy với đội chuẩn. |
| 29, 31 | Yasuo Baron, giữa | Hỗn hợp | Chùy Gai trùng nhóm với Nỏ Tử Thủ ở ô đầu. Đao Tím chưa đáng bỏ xuyên giáp hoặc Vũ Điệu Tử Thần trong trận này. |
| 32–34 | Yone Baron, rừng, giữa | Phép | **Đạt.** Từng có kháng phép từ món lớn nhưng giữ Giày Cuồng Nộ. Sau khi tách hiệu quả phòng thủ và kiểm lại khi bớt từng địch, cả ba đường dùng Giày Thủy Ngân. |

**Ba câu mới chưa đạt** đều gặp Ornn, Sion, Galio, Cho'Gath, Braum. Trượng Hư Vô và Dây Chuyền Chữ Thập cùng giá 3.000. Giữ nguyên trang bị đã hoàn thành, ngọc, giày và phép rồi thử riêng hai món ở ô nêu dưới. Trong bảng, hai số là phần trăm máu mục tiêu mất mỗi giây và số giây còn đánh được theo `effort`. Đây là ước lượng từ Lab, chưa phải kết quả chơi thật.

| Tướng và ô so | Chọn Dây Chuyền | Thử Trượng Hư Vô | Rủi ro |
|---|---|---|---|
| Ekko rừng, ô 3 | 12,36% và 8,07 giây | 14,69% và 6,52 giây | Mũ vẫn đứng trước Trượng, xuyên phép từ thứ ba xuống thứ năm. |
| Ekko giữa, ô 3 | 13,29% và 8,07 giây | 15,62% và 6,52 giây | Cùng thứ tự trên khi thay Trừng Phạt bằng Thiêu Đốt. |
| Twisted Fate giữa, ô 4 | 8,70% và 8,92 giây | 10,01% và 7,58 giây | Có Liandry và Kiếm Tai Ương. Trượng chỉ còn là phương án thay Mũ. |

Chỉ thay Galio bằng Zed sau hai món, mức tăng tương đối của Dây Chuyền ở ba ca lần lượt từ +0,0313, +0,0298, +0,0417 về −0,0303, −0,0313, −0,0019. Lựa chọn có phản ứng với nguồn sát thương. Cả ba vẫn có rủi ro thiếu xuyên phép khi địch mua kháng phép sớm. Chưa có căn cứ ép một thứ tự chung.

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

**Chỗ còn yếu:** tỉ lệ thắng không tự đổi theo patch notes, nên mức cộng trừ cho tướng vừa bị chỉnh là ước lượng, và hết tác dụng khi dán bảng tỉ lệ thắng mới hơn. Nên dán các bản theo thứ tự ra; dán thiếu một bản ở giữa thì những số chỉ có ở bản đó không khớp và bị bỏ qua.

### 6. Trang bị cho mọi tướng, và Yuumi (xong ngày 26/12/2026)
Lab chọn trang bị, giày, ngọc và phép cho cả 144 tướng thay cho các luật đổi món viết sẵn theo từng kiểu. Yuumi là tướng thử thứ hai: ngoài trang bị, Lab còn trả lời bám ai, giữ chiêu cho lúc nào, khi nào được rời ra.
**Xong khi:** trên bộ đề trang bị viết trước, kiểu lên đồ nào cũng đúng ít nhất bằng luật cũ; Yi không tụt; đề của Yuumi 28/28.
**Kết quả:** bộ đề trang bị đúng 1.318 trên 1.361 câu, luật cũ đúng 1.088. Yi 42/42, Yuumi từ 17/28 lên 28/28. Kiểm thử giữ mức thấp nhất cho từng kiểu trong 21 kiểu lên đồ.

**Cách tính:**
- Giá trị của một món là phần tăng thêm về sức đánh và thời gian sống sót của tướng đó trước đội địch này, so với trước các đội hay gặp. Tướng tăng cường và người bám thì tính qua đồng đội được giúp.
- Danh sách món được chọn đi theo kiểu lên đồ (`app/data/pools.json`), riêng Yi có danh sách của mình.
- Tướng đỡ đòn đổi được cả món đầu, nhưng món mới không được làm cho mình yếu hơn trong chính trận đó.
- Bám ai: thử trao lá chắn, máu hồi và tốc độ đánh cho từng đồng đội rồi xem đội lợi nhất ở đâu. Master Yi gặp năm tướng khống chế thì bám xạ thủ, gặp đội ít khống chế thì bám Yi.

**Lộ ra và đã sửa:**
- Năm tướng không có khống chế lẫn chiêu cơ động vẫn bị bảo giữ những chiêu đó; 36 tướng không có khống chế bị bảo giữ khống chế khi gặp đội nhiều sát thủ.
- Dữ liệu ghi nội tại của Yuumi tạo lá chắn, trong khi bản hiện tại là hồi máu.
- Danh sách mục tiêu bảo giữ cùng một chiêu cho bốn tướng địch.

**Bỏ, và lý do:** luật đổi món riêng cho từng kiểu lên đồ, vì Lab trả lời đúng hơn trên cùng bộ đề. Phần lên đồ theo thế trận (lợi thế, bất lợi) vẫn theo luật cũ vì Lab chưa tính được.

**Chỗ còn yếu:** 1.361 câu do Claude viết từ kiến thức phổ thông, trước khi viết phép tính, nhưng các con số giả định được chỉnh trong lúc xem điểm của chính bộ đề này. Điểm vì thế cho thấy Lab hơn luật cũ, chưa cho thấy Lab đúng tới đâu trong trận thật. 43 câu còn sai nằm nhiều nhất ở pháp sư sát thương dồn (123/136), đấu sĩ phép (90/96) và xạ thủ chí mạng có xuyên giáp (45/49).

### 7. Cách giao tranh của mọi tướng (xong ngày 26/12/2026)
Lab trả lời cho từng trận: việc của mình là gì, đánh ai và vì sao, chờ chiêu nào của ai, giữ chiêu nào của mình cho lúc nào, ở lại với đồng đội nào. Thay câu giao tranh viết tay của 142 tướng. Volibear là tướng mẫu của nhóm lao vào (chủ dự án chọn).
**Xong khi:** đạt bộ đề viết trước; không tướng mẫu nào lặp một câu ở quá 35% số trận; Yi 42/42 và Yuumi 28/28 không tụt.
**Kết quả:** bộ đề 79/79, câu viết tay cũ đúng 24/79. Tướng mẫu lặp nhiều nhất là Lulu, 32% trên 300 trận; Volibear 7%. Trước đó Garen lặp 100%, Darius 82%, Leona 78%. Yi 42/42, Yuumi 28/28.

**Cách tính:**
- Lối chơi suy ra từ chiêu và trang bị: đánh gần, hỗ trợ đỡ đòn, hỗ trợ bảo vệ, sát thương đều từ xa, dồn chiêu từ xa. Từ đó ra việc trong trận: mở giao tranh, vào sau, ở lại, bảo vệ, đứng xa.
- Mở giao tranh chỉ dành cho người tự tới được đội hình địch, hoặc khống chế từ rất xa, và không phải nguồn sát thương chính. Cảnh báo "Thiếu tướng mở giao tranh" và bảng phân công hỏi cùng một chỗ này.
- Nhiều tướng địch tới được tuyến sau thì người khống chế được ở lại giữ xạ thủ thay vì lao vào.
- Người đứng xa được nhắc chiêu bắt được mình trước, rồi mới tới mục tiêu. Mục tiêu có tường chặn đạn bị xếp sau.
- Tám tướng có cơ chế mà bộ chiêu không nói hết (Darius, Fiora, Gnar, Samira, Viego, Urgot, Heimerdinger, Annie) có thêm một câu riêng; Jarvan IV được dặn ghép chiêu 3 với chiêu 1.

**Lộ ra và đã sửa:**
- Sơ đồ, phân công và nhiệm vụ nói khác nhau: được dặn ở lại nhưng vẫn vẽ ở tuyến trước hoặc vẫn bị giao mở giao tranh.
- Một chiêu bị giao hai việc: giữ cho người này ở câu trên, dành cho người khác ở câu phối hợp, bảng mục tiêu hoặc khu dành chiêu. Khoảng một phần ba số trận bị như vậy.
- Câu "địch không có mục tiêu mỏng" chỉ nhìn người được chọn, nên sai khi người đó không mỏng mà đội địch vẫn có người mỏng. Nay xét cả đội, kể cả với Master Yi.
- Yasuo bị dặn hất tung bằng chiêu cuối. Nay chiêu này chờ đồng đội hoặc chiêu 1 của Yasuo hất tung địch trước.
- Khu "Tình huống trong trận" hỏi điều đội hình địch đã có sẵn. Nay chỉ hỏi điều làm đổi trang bị.
- Tướng không tự tiếp cận được, như Yuumi, bị bảo vòng từ cánh. Nay việc đó ghi tên đồng đội làm được.
- Bản AI viết văn nói, nhắc phép bổ trợ không mang theo, lặp ý giữa các phần. Nay lời dặn cho Claude chặt hơn, và chữ được sửa bằng luật trước khi hiện.
- Nhãn gán tay sót vài tướng mở giao tranh được: Braum, Poppy, Volibear, Shen.

**Chỗ còn yếu:** 79 câu do Claude viết từ dữ kiện chiêu trước khi viết mã, nhưng mã được chỉnh trong lúc xem điểm, và ba câu được sửa hoặc bỏ vì chính câu đó viết sai. Điểm vì thế cho thấy Lab trả lời theo trận, chưa cho thấy Lab đúng tới đâu trong trận thật. Hỗ trợ bảo vệ vẫn là nhóm lặp nhiều nhất vì ít chiêu để chọn. Tầm của 188 chiêu là ước lượng, nên câu "đứng ngoài tầm" có thể lệch.

### Ngoài chặng: bước Trong trận (xong ngày 26/12/2026)
Khu "Tình huống trong trận" ở cuối bước Sẵn sàng thành một bước riêng (chủ dự án yêu cầu). Người chơi ghi điều đội hình không cho biết: thế trận, tướng mạnh nhất mỗi bên, ai vắng mặt, đã mua gì. Lab tính lại việc nên làm, món mua tiếp và cách giao tranh từ những điều đó.

- Tướng địch đang mạnh thành mục tiêu và mối đe dọa được xét trước. Đồng đội đang mạnh thành người được bảo vệ nếu gây đủ sát thương; tướng đỡ đòn và hỗ trợ thì chỉ có lời khuyên phối hợp.
- Tướng vắng mặt biến mất khỏi mọi câu: không chờ chiêu, không nhắm tới, không nhờ bảo vệ.
- Hơn hay kém người, và ai còn Trừng Phạt, quyết định lấy Baron, lấy Rồng, phá trụ hay lùi.
- Món đã mua giữ nguyên, phần còn lại tính lại; đủ sáu món thì chỉ nói đổi món nào.

**Phát triển theo Master Yi và Yuumi (chủ dự án yêu cầu, 26/12/2026).** Bộ đề `lab/exam/live.mjs` giữ nguyên đội hình, chỉ đổi tình hình, viết trước khi sửa. Lần chấm đầu: Yi 12/26, Yuumi 6/26. Đọc lại kết quả và ảnh chụp màn hình thì thêm mười câu mà bản sửa đầu vẫn sai. Nay Yi 33/33, Yuumi 29/29. Những gì đổi:

- Kém người: chỉ nói cách rút (giữ chiêu nào để né, chạy bằng gì), không còn mục tiêu để hạ. Trước đó tab vừa bảo lùi vừa bảo lao vào kết liễu. Áp dụng cho mọi tướng.
- Địch còn nhiều nhất hai người: lấy mục tiêu trước, người đi rừng được dặn cách dùng Trừng Phạt. Áp dụng cho mọi tướng.
- Tướng địch đang mạnh: Yi biết giữ chiêu 1 cho chiêu nào của người đó; Yuumi biết giữ lá chắn cho lúc nào và dùng Kiệt Sức lên ai. Một chiêu chỉ được giao cho một việc trước.
- Yuumi: đồng đội mạnh thì chuyển sang bám người đó và đổi thứ tự trang bị theo người đó; người đó vắng mặt thì bám tạm người khác; không còn ai thì ở lại căn cứ.
- Người vắng mặt không được giao việc ở bất cứ khối nào; lúc phải rút thì không còn câu nào bảo vào giao tranh, phản công hay tranh mục tiêu. Áp dụng cho mọi tướng.
- Tải lại trang không còn làm mất trận: trình duyệt đôi khi đưa bộ nhớ trống cho tệp HTML vừa tải lại, nay app giữ thêm một bản sao trong thẻ đang mở. Lỗi này có từ trước và được tìm ra khi chạy bộ kiểm tra màn hình.
- Món nhiệm vụ của hỗ trợ tự nâng cấp nên không còn là món mua tiếp. Lời dặn không bảo mua món nằm ngoài khối trang bị.

**Chỗ còn yếu:** ngoài Yi và Yuumi, câu cho lúc người chơi đang mạnh hoặc đang yếu và câu đối phó tướng địch đang mạnh vẫn là câu viết sẵn. Mức ảnh hưởng của một tướng "đang mạnh" (nặng gấp 1,6 lần) là con số ước lượng, chưa đo được từ trận thật.

### Ngoài chặng: gom bản trước vào suite (xong ngày 27/12/2026)
Chủ dự án yêu cầu đem mọi thứ của bản trước (nhánh `archive/before-strategist-only`: Core, Laboratory, Yi Lab, Strategist) gom vào suite đang có. Mọi dữ kiện và luật đã được đối chiếu từng mục; chỗ hai bên khác nhau thì thông báo mới nhất của Riot thắng, sau đó tới ảnh chụp trong game.

**Đã đem lên**

| Phần của bản trước | Về đâu | Lời khuyên nào đổi |
|---|---|---|
| 34 → 52 ngọc | `core/runes.json` | Lab chọn trong đủ 52 ngọc, ví dụ thêm ngọc phá trụ khi đối thủ khó cản đẩy đường |
| 48 thành phần, 110 công thức, 11 bản nâng cấp và biến đổi, Sách Chiêu Hồn Mejai và Vòng Thì Thầm | `core/shop.json`, `core/items.json` | Nêu thành phần nên mua sớm vì đã có sẵn thứ cần (giảm hồi máu, ngưng đọng, giải khống chế, giáp); đủ sáu món thì nhắc nâng cấp giày |
| Bản đồ: bãi quái, mục tiêu lớn, trụ, lính, địa hình, tiền thưởng, Trừng Phạt | `core/map.json`, `lab/epic.js` | Đội nào hạ Baron nhanh hơn, Rồng nào đáng tranh hơn và nhờ ai, địa hình mới giúp chiêu nào |
| 727 ghi chép chiêu | `core/champions.json` | 80 chiêu của 65 tướng được sửa hoặc bổ sung: lao tới, chặn lướt, đứng vận, làm chậm đi kèm khống chế, miễn làm chậm, giảm kháng phép, sát thương chuyển thành chuẩn |
| 550 chiều tương tác giữa hai tướng địch | `app/src/lab.js`, `lab/lane.js`, `lab/meet.js` | Bất tử gặp chiêu kết liễu, chặn sát thương từ ngoài vùng, khống chế nằm ở nội tại |
| Tương tác giữa hai đồng đội | `lab/pair.js` | Làm chậm rồi trói, trói rồi choáng, khống chế có điều kiện rồi đặt bẫy, tăng sức mạnh đòn đánh, tăng sát thương phép |
| 37 luật về trang bị, ngọc, phép và tướng đặc thù | `lab/gear.js`, `lab/score.js` | Đã có sẵn trong phép tính của Lab; kiểm lại trên 206 cặp tướng và đường trước tám đội hình |
| 60 tình huống nghiên cứu của Yi Lab | `core/`, `lab/exam/` | Mọi cơ chế đã có trong Core; tình huống có đáp án rõ đã nằm trong bộ đề |

Trên 550 chiều tương tác, số chiều app nêu đúng chiêu và đúng tướng tăng từ 436 lên 471. Phần còn lại Lab vẫn tính nhưng nhường chỗ cho câu quan trọng hơn, vì mỗi chiêu chỉ được giao một việc và mỗi thẻ tướng địch chỉ có một lời dặn. Kiểm tra chéo với bảng khắc chế tăng từ 0,714 lên 0,722 về xếp hạng, từ 0,755 lên 0,763 về chiều.

**Không đem lên, và lý do**

| Phần | Lý do |
|---|---|
| Biên bản bằng chứng, mã băm, cổng duyệt, vòng kiểm định, hồ sơ chuyển đổi, ảnh nghiệm thu, tệp nén chia phần | Giấy tờ về cách làm việc, không nói gì về game |
| Danh sách câu hỏi còn mở, sổ nợ, sổ hiệu chỉnh, sổ nghiệm thu | Phần lớn trống; câu hỏi nào còn giá trị đã ghi vào `unsure` của `core/map.json` hoặc dấu `?` trong Core |
| Bộ mô phỏng giao tranh của Yi Lab, bộ tính sát thương của Laboratory | Chạy bằng Python hoặc cần nhập tay từng tình huống; `lab/score.js` và `lab/gear.js` trả lời cùng câu hỏi ngay trong app |
| 29 trận mẫu của Yi Lab | Dữ liệu dựng để thử mã, không phải trận thật |
| Giả định thu nhập, thời gian vung chiêu, thứ tự áp hiệu ứng | Con số tự đặt, không có nguồn |
| Chỉ số gốc và hồi chiêu khác với Core (7 trên 576 chỉ số, 31 hồi chiêu) | Core theo ảnh chụp trong game, mới hơn; phần lớn chênh lệch hồi chiêu là do cách ghi chiêu tích trữ |
| Vài luật nhỏ: Kiệt Sức hay Lá Chắn không cứu chắc trước chiêu kết liễu, Tốc Biến qua tường chặn lướt, hồi máu khi đã có tướng bảo vệ | Không làm đổi việc người chơi cần làm |
| Vài chi tiết nhỏ của chiêu: Amumu giảm sát thương cố định, Leona để đồng đội kích nổ ấn, Zilean cho kinh nghiệm, Garen tự hồi máu, làm chậm dưới 20% | Không làm đổi lời khuyên nào |

**Có trong Core nhưng chưa bao giờ được khuyên dùng:** Sách Chiêu Hồn Mejai, vì giá trị phụ thuộc số lần hạ gục mà app không biết trước.

### Ngoài chặng: rà cách hoạt động của từng chiêu (xong ngày 27/12/2026)

Trước khi làm tiếp từng tướng, 576 chiêu và 144 nội tại trong Core được đọc lại cùng phần mô tả trong ảnh. Chỗ thiếu nhiều nhất không phải con số mà là chiêu trúng bằng cách nào.

- **Core** ghi thêm: chiêu phải nhắm hay chọn thẳng mục tiêu, dừng ở đơn vị đầu tiên hay ở tướng đầu tiên, có phải đạn bay không, có cần bắn trúng mới lướt tới không, chiêu nào kéo về chỗ cũ. Bốn nội tại từng để trống (Karma, Pantheon, Renekton, Vladimir) đã có dữ kiện. Bốn chiêu từng để hồi chiêu "chưa biết" thật ra không hồi theo thời gian.
- **Lab** nhờ đó phân biệt ba việc từng tính chung là "chiêu phải nhắm": né được, đứng sau đồng đội để tránh được, và bị tường gió chặn được. Chiêu móc chỉ kéo tới khi trúng (Amumu, Lee Sin, Leona, Nautilus) vẫn mở được giao tranh nhưng không còn được khuyên dùng để thoát.
- **Trang bị**: 23 lần trong bộ đề app đổi món mà không nêu được vì tướng nào, nay còn 8, đều là tướng đỡ đòn gặp cả đội gây sát thương phép. Hai món cùng trị một điều thì món vừa đổi vào phải hơn hẳn mới được mua trước món quen dùng. Bộ đề trang bị đúng 1.323/1.361 câu, trước đó 1.321.
- **Sức mạnh phép thuật**: phần cộng theo phần trăm (Mũ Phù Thủy Rabadon) nay nhân mọi nguồn, kể cả phần Vladimir đổi từ máu, phần đổi từ năng lượng và chỉ số thích ứng của ngọc.
- **Màn hình**: gần 100 trong 250 trận thử có câu đổi. Có thêm lời dặn đứng sau tướng đỡ đòn để tránh chiêu móc; bớt lời dặn dùng tường gió với chiêu không phải đạn.
- **Số có nguồn thay cho số đoán**: tầm chiêu của Kindred, Smolder, Samira (trước đây đọc nhầm "100% tầm đánh" thành 100), thời gian hất tung của Annie và Taliyah, mức làm chậm của Ashe, sát thương của Bùa Đỏ, linh hồn Rồng theo địa hình.
- **Từng chưa có nguồn chắc**, chốt ngày 29/12/2026 từ ảnh phòng tập của chủ dự án: tầm đánh của Skarner 175, Vel'Koz 550, Yunara 600 (trước đó đoán 575); bùa của Baron đầu tiên kéo dài 120 giây. Bốn điểm bản đồ từng để ngỏ đã chốt ngày 28/12/2026, căn cứ ghi trong `core/README.md`.
- **Nội tại theo cấp** (28/12/2026): 62 nội tại trước đây chỉ ghi số ở cấp 1 nay có cả mức cấp 15, nên Lab không còn tính thiếu sát thương giữa trận của Jax, Warwick, Sett, Graves. Chiêu 1 của Tryndamere bỏ phần sát thương cố định mà bản 7.3 đã xóa. Lab chỉnh theo bốn chỗ: nội tại có hồi chiêu thì tính theo hồi chiêu, ngưỡng nhận ra tướng sống nhờ đòn đánh, mức chênh tối thiểu để đổi món, và khi hai đồng đội được lợi ngang nhau thì tính cho người đánh xa. Bộ đề trang bị tăng từ 1.326 lên 1.330 câu đúng.
- **Hệ số tốc độ đánh** (28/12/2026): Rek'Sai từ 0,75 xuống 0,625, Sylas từ 0,8 xuống 0,645; trước đó Lab tính dư tốc độ đánh mua từ trang bị của hai tướng này. Lab chỉnh theo hai chỗ: tướng giúp đồng đội và món nhắm vào một điều của địch được đổi món khi chênh lệch chắc ở mức 1,15 lần dao động, các món khác cần 1,33 lần thay vì 1,3. Bộ đề trang bị lên 1.331 câu đúng.
- **Trận bình thường vững hơn** (28/12/2026): Lab bốc 61 đội theo bảng tỉ lệ chọn thay vì 15 để làm mốc so sánh. Đổi bảng ngày 23/12 sang bảng ngày 27/12 thì 135 trên 1.367 bộ đồ có món, giày hoặc phép khác đi, trước đó là 256. Trên sáu bảng (bảng cũ và năm bậc của bảng mới), số câu đúng nằm từ 1.324 tới 1.340. Mức chênh để đổi món được đặt lại: 1 lần dao động, riêng giày và món nhắm vào một điều của địch là 0,85 lần. Món không nêu được vì tướng địch nào thì không đổi.
- **Bảng tỉ lệ thắng ngày 27/12/2026**: thêm Diana (rừng, giữa), Zoe và Kayle (giữa), bỏ Tristana đường Baron và Norra. Kayle có bộ đồ đường giữa, mượn bộ đường Baron và đổi phép sang Lá Chắn. Bộ đề trang bị đúng 1.333/1.367 câu; Lab trước đó đúng 1.327 trên cùng bảng và cùng bộ đề. Ba kiểu lên đồ thấp hơn mức cũ từ một tới ba câu nên mức thấp nhất được ghi lại: `fig` 174 xuống 171, `critm` 45 xuống 42, `ench` 44 xuống 43. Ba kiểu tăng: `mburst` 125 lên 126, `apa` 93 lên 94, `apf` 83 lên 90, trong đó sáu câu là câu mới của Kayle.
- **Tỉ lệ thắng của năm tướng hiếm** (29/12/2026): Bard, Gragas, Nilah, Norra, Singed được chọn dưới 1% ở nhóm Cao Thủ trở lên nên không có trong bảng chính. Bốn tướng lấy ở nhóm khác của chính bảng Tencent, Nilah lấy ở WRstats (toàn cầu, mẫu nhỏ). Các số này nằm riêng ở `few` trong `app/data/meta.json`, chỉ để nói cho người chơi biết; Lab không dùng chúng để dựng trận bình thường vì hai máy chủ và các nhóm hạng lệch nhau (Amumu 57,2% ở WRstats, 53,8% ở Tencent).
- **Kháng phép của Jax và Fiora** (29/12/2026): từng báo 22 trong 40 trận gặp ba tướng phép không có món kháng phép, nhưng số đó chưa tính giày; tính cả giày là 13. Lab không mua thiếu: tỉ lệ đi Giày Thủy Ngân ở 200 trận thử là 26% cho cả hai, người chơi ở WRstats là 31% (Jax) và 12% (Fiora). Gặp từ bốn tướng phép thì trận nào cũng có đồ kháng phép; các trận còn lại địch gây chừng một nửa sát thương vật lý. Khi rà lại thấy Core bỏ sót kháng phép từ chiêu của bảy tướng, đã bổ sung. Nhờ vậy Olaf đi rừng được dặn giao tranh cùng đội thay vì hạ một người rồi rút. Jax bền hơn nên từng được gợi ý thay cho Malphite, Rammus, Shen khi đội thiếu tướng đỡ đòn; Lab nay chỉ tính là đỡ đòn từ mức tuyến trước (0,65 thay vì 0,62), và gợi ý bù đúng chỗ thiếu ở 248 trong 368 câu, trước đó là 243.
- **Bộ đồ gốc của Jax để lại tới bản 8.0**: năm nguồn đọc ngày 29/12/2026 đều đi Giày Thép Gai, còn app để Giày Phàm Ăn; ba nguồn mở đầu bằng Dusk and Dawn, hai nguồn bằng Trinity Force. Thử đổi giày thì Yi gặp Jax cùng bốn tướng khống chế mất món thoát khống chế (câu B01), nên chưa đổi.
- **Chỗ còn yếu**: phép tính trang bị lâu hơn khoảng một phần ba. Số câu đúng vẫn chênh nhau 16 câu giữa bảng thấp nhất và bảng cao nhất.

### 8. Từng tướng một, theo thứ tự ABC (bắt đầu ngày 27/12/2026)
Chủ dự án chọn làm xong hẳn từng tướng rồi mới sang tướng kế tiếp, mỗi tướng làm trọn cả app: lý do cấm và chọn, bước Sẵn sàng, tab Trong trận. Chặng này thay cho hai đề xuất cũ (Lab tính nhịp đi đường; bỏ dần nhãn gán tay): làm tới tướng nào thì tướng đó bỏ câu viết sẵn.

**Akshan, Alistar, Ambessa, Amumu, Annie, Ashe, Aurelion Sol và Aurora xong ngày 31/12/2026, trừ trang bị.** Chủ dự án dặn để phần trang bị của Akshan và Alistar lại, các tướng sau làm theo cùng cách: chờ bản 8.0 vì bản đó có thể đổi nhiều món. Khi đó các tướng đã làm trước cũng được làm lại trang bị, xem [Đang ở đâu](#đang-ở-đâu). Cùng ngày, chủ dự án bảo làm tiếp hết các tướng bắt đầu bằng chữ A: sau Aurelion Sol còn Aurora, mỗi lúc một tướng.

**Chữ B (chủ dự án bảo làm ngày 01/01/2027):** Bard, Blitzcrank, Brand, Braum, mỗi lúc một tướng, mỗi tướng một lượt gộp. Trang bị cũng để sau bản 8.0.

**Chữ C (chủ dự án bảo làm ngày 01/01/2027):** Caitlyn, Camille, Cho'Gath, Corki, cùng cách làm với chữ B. Đã xong cả bốn, trừ trang bị. Cassiopeia chưa có trong Tốc Chiến.

**Chữ D (chủ dự án bảo làm ngày 01/01/2027):** Darius, Diana, Dr. Mundo, Draven, cùng cách làm với chữ C, trừ trang bị. Đã xong cả bốn.

**Chữ E (chủ dự án bảo làm ngày 02/01/2027):** Ekko, Evelynn, Ezreal, cùng cách làm với chữ D, trừ trang bị. Elise chưa có trong Tốc Chiến.

**Chữ F (chủ dự án bảo làm ngày 02/01/2027):** Fiddlesticks, Fiora, Fizz, cùng cách làm với chữ E, trừ trang bị. Đã làm xong lời khuyên cho ba tướng chữ F, qua bộ đề riêng và chung. Dừng để cập nhật bản 8.0; từ chữ G trở đi chờ chủ dự án bảo. Các kiểm CI còn phải qua trước khi gộp.

Cách làm cho mỗi tướng:
1. Viết bộ đề của tướng đó vào `lab/exam/roster.mjs`: gặp ai thì đi đường, lên đồ, giao tranh ra sao; đang mạnh, đang yếu thì đổi gì.
2. Đọc toàn bộ chữ app đưa ra cho mọi đường tướng đó đi, trước nhiều đội hình.
3. Sửa Core và Lab theo nguyên tắc chung, không viết riêng cho một tướng; thêm tên tướng vào `DONE`.
4. Qua bộ đề chung `lab/exam/common.mjs`: đi lệch vị trí ở mọi đường, và 18 tình huống giữa trận (mua tiếp món nào, ai vắng mặt, ai đang mạnh, bạn đang yếu). Tướng bám vào đồng đội như Yuumi có bộ đề riêng.
5. Chạy lại mọi bộ đề cũ, `app/tests/own.mjs` và bộ kiểm tra màn hình.

| Tướng | Trước trận | Trong trận | Ghi chú |
|---|---|---|---|
| Aatrox (Baron, rừng) | 39/39 | 25/25 | Đề riêng, lần chấm đầu: 6/23 và 4/7 |
| Ahri (giữa) | 40/40 | 25/25 | Đề riêng, lần chấm đầu: 13/24 và 3/7 |
| Akali (giữa) | 41/41 | 25/25 | Đề riêng, lần chấm đầu: 16/25 và 4/7 |
| Akshan (giữa) | 46/46 | 27/27 | Đề riêng, lần chấm đầu: 16/27 và 4/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Alistar (hỗ trợ) | 38/38 | 26/26 | Đề riêng, lần chấm đầu: 10/26 và 5/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Ambessa (Baron, rừng) | 45/45 | 26/26 | Đề riêng, lần chấm đầu: 20/29 và 4/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Amumu (rừng) | 45/45 | 26/26 | Đề riêng, lần chấm đầu: 14/27 và 7/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Annie (giữa) | 43/43 | 26/26 | Đề riêng, lần chấm đầu: 13/27 và 4/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Ashe (Rồng) | 41/41 | 27/27 | Đề riêng, lần chấm đầu: 15/28 và 8/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Aurelion Sol (giữa) | 40/40 | 26/26 | Đề riêng, lần chấm đầu: 17/24 và 6/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Aurora (giữa) | 40/40 | 26/26 | Đề riêng, lần chấm đầu: 15/24 và 6/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Bard (hỗ trợ) | 38/38 | 27/27 | Đề riêng, lần chấm đầu: 11/26 và 7/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Blitzcrank (hỗ trợ) | 40/40 | 27/27 | Đề riêng, lần chấm đầu: 6/28 và 6/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Brand (giữa, rừng, hỗ trợ) | 37/37 | 27/27 | Đề riêng, lần chấm đầu: 11/28 và 3/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Braum (hỗ trợ) | 40/40 | 27/27 | Đề riêng, lần chấm đầu: 10/28 và 6/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Caitlyn (Rồng) | 42/42 | 27/27 | Đề riêng, lần chấm đầu: 14/29 và 7/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Camille (Baron) | 45/45 | 26/26 | Đề riêng, lần chấm đầu: 23/28 và 6/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Cho'Gath (Baron, đi rừng) | 47/47 | 26/26 | Đề riêng, lần chấm đầu: 18/31 và 5/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Corki (Rồng) | 40/40 | 27/27 | Đề riêng, lần chấm đầu: 13/27 và 5/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Darius (Baron, rừng) | 49/49 | 27/27 | Đề riêng, lần chấm đầu: 19/33 và 7/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Diana (rừng, giữa) | 49/49 | 27/27 | Đề riêng, lần chấm đầu: 23/34 và 4/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Dr. Mundo (Baron, rừng) | 49/49 | 27/27 | Đề riêng, lần chấm đầu: 19/33 và 4/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Draven (Rồng) | 42/42 | 27/27 | Đề riêng, lần chấm đầu: 14/29 và 6/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Ekko (giữa, rừng) | 50/50 | 27/27 | Đề riêng, lần chấm đầu: 19/35 và 5/9. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Evelynn (rừng) | 46/46 | 26/26 | Đề riêng, lần chấm đầu: 17/28 và 4/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Ezreal (Rồng, giữa) | 40/40 | 26/26 | Đề riêng, lần chấm đầu: 17/30 và 6/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Fiddlesticks (rừng) | 45/45 | 26/26 | Đề riêng, lần chấm đầu: 10/28 và 6/8. Chưa có đề trang bị riêng, làm sau bản 8.0 |
| Fiora (Baron) | 33/33 | 24/24 | Đề riêng viết trước, 16 trước trận và 6 trong trận; chưa làm trang bị. |
| Fizz (giữa, rừng) | 31/31 | 24/24 | Đề riêng viết trước, 16 trước trận và 6 trong trận; chưa làm trang bị. |
| Master Yi (rừng) | 42/42 và 18/18 | 33/33 và 18/18 | Đề riêng và đề chung |
| Yuumi (hỗ trợ) | 28/28 | 29/29 | Đề riêng |

**Chữ F: Fiora và Fizz (02/01/2027).** Bộ đề viết từ Core và mô tả chính thức của Riot, chấm trước khi chỉnh: còn 11 câu trượt (Fiora) và 14 (Fizz), tính cả đề chung. Sau sửa đạt theo bảng trên. Một biểu thức kiểm tra Fizz phải phân biệt tiếng Việt **ném** với **né**, không thay kỳ vọng không dùng chiêu cuối để thoát. Các cơ chế mới:
- Điểm yếu có hướng, chiêu cuối mở bốn điểm; nhắc tránh né đòn của Jax, mù của Teemo, tích chảy máu của Darius. Khống chế khi phản đòn chỉ xảy ra nếu đỡ được khống chế, nên không giao cho người chơi choáng chủ động hay bảo vệ đồng đội như một khống chế chắc chắn.
- Chiêu ném đánh dấu rồi mới khống chế: ném trước, chờ trúng rồi áp sát; dành chiêu lướt không thể bị chọn làm mục tiêu cho né đòn, không hứa ngắt chiêu ngay bằng dấu trễ; đi rừng có gank từ cấp 5.
- Không đổi mục tiêu nghiên cứu CSE, không đổi trọng số hay trang bị. Chạy lại bench giữ nguyên 366/500, 77/111 và thứ hạng phối hợp 0,748378; khớp thử 0,737 thứ hạng, 0,771 đúng chiều, không thay trọng số đã chốt. Không coi đây là kiểm định mới hay bằng chứng 8.0. Kiểm ngẫu nhiên lần đầu phát hiện câu nhiệm vụ đẩy đường xa lặp ở 76/88 trận Fiora, Fizz bị nhắc ngừng đánh thường dù chủ yếu gây sát thương bằng chiêu, và câu bắt mục tiêu mạnh thiếu đồng đội; đã sửa các cơ chế; 34/34 luật ngẫu nhiên của Fiora và Fizz đạt. CI lần hai phát hiện câu nhiệm vụ đẩy lẻ mới làm lệch kế hoạch Yi; thu hẹp thay đổi về đúng cơ chế điểm yếu theo hướng, chạy lại 800 trận Yi đạt. Giữ mọi sàn kiểm thử.

Lần chấm đầu của bộ đề chung, trên ba tướng Aatrox, Ahri và Yi: 77/79 trước trận, 58/59 trong trận; thêm đề "bạn đang yếu" thì 65/68. Bộ luật chung trong `own.mjs` khi áp cho cả bốn tướng hỏng 14 luật ở lần đầu.

**Aatrox đã làm đổi những gì cho cả suite:**
- Đi đường: Lab chỉ ra chiêu nào của đối thủ chặn, né hay thoát khỏi chiêu chính của mình, chiêu nào phải né trước (`lab/lane.js`). Chiêu kéo được xếp trên chiêu làm chậm.
- Lý do chọn: không còn vừa khen vừa chê sát thương lên cùng một địch; đấu sĩ đánh gần không còn được khen là bảo vệ đồng đội. Khi chưa biết đội hình nào, tướng đã làm xong nêu điểm mạnh Lab tính được thay cho tên loại tướng.
- Trang bị: trong những người làm món xuyên giáp hay món hạ nhanh đáng giá, người dày giáp hay nhiều máu nhất được nêu tên trước.
- Kế hoạch đội: đội mạnh sớm thì ghi rõ ai mạnh sớm, bỏ người đang yếu hơn ở đường của mình; hai đội không còn được mô tả bằng hai lối đánh trái nhau.
- Giao tranh: tướng càng đánh lâu càng lợi được dặn đợi thêm khống chế nào của địch rồi mới ở lại tới cùng; trước đây câu này giống nhau ở mọi trận. Câu dạy dùng chiêu 1 cũng vậy: nay nêu tên những tướng địch không có chiêu thoát.
- Mối đe dọa: chỉ bảo chờ chiêu cuối khi chiêu đó khống chế được mình; chiêu cuối kết liễu thì dặn rút khi máu xuống thấp. Chiêu đã được dặn ở phần diễn biến thì phần này và lời nhắc cuối nói điều khác.
- Trong trận: lúc bạn đang mạnh, câu dặn theo bộ chiêu và theo thế của cả đội.

**Ahri đã làm đổi những gì cho cả suite:**
- Đi đường: Lab xác định chiêu mở đầu của mỗi tướng (`keyOf` trong `lab/lane.js`), rồi chỉ ra ai có tường chắn đạn, lá chắn khống chế, tàng hình hay chạy nhanh để tránh đúng chiêu đó. Đối thủ không có chiêu thoát thì được dặn thời điểm dùng.
- Lý do chọn: chiêu khống chế mạnh không còn bị chê là kém giá trị chỉ vì địch ít chiêu để ngắt hay ít người áp sát; sát thương chuẩn không còn bị gọi là sát thương theo máu; "kém hiệu quả" chỉ nêu trước người có giáp hoặc kháng phép cao thật. Điểm xếp hạng giữ nguyên, chỉ đổi lý do được nêu.
- Dồn chiêu từ xa: câu lúc đang mạnh nêu bắt ai, bằng chiêu nào, đợi địch dùng chiêu gì; câu cuối trận nêu ai dễ áp sát mình nhất, hoặc hạ xong người đầu thì chuyển sang ai.
- Không trái nhau: khống chế đã dành cho mục tiêu của mình thì lời dặn chung không bảo dành cho kẻ áp sát; mục tiêu cũng đang mạnh thì dặn đi bắt cùng đồng đội.
- Dung lượng: chủ dự án bỏ giới hạn dung lượng của file, vì file chạy offline và mỗi tướng sẽ thêm một phần riêng.

**Yi và Yuumi được đưa lên cùng mức với Aatrox và Ahri** (chủ dự án hỏi hai tướng này đã dùng được thật chưa; câu trả lời lúc đó là chưa trọn):
- Yuumi: bỏ mọi câu viết cho người tự đi bộ, tự dọn lính, tự đi hạ gục, cắm mắt một mình. Thẻ của từng tướng địch nói lá chắn dành cho ai trước và khi nào được rời ra; lúc yếu thế nêu đích danh ai hạ gục được Yuumi.
- Yi: nhiệm vụ nêu hạ ai trước rồi chuyển sang ai; cuối trận nêu ai khống chế được từ xa; chiêu 1 chỉ được dặn giữ để né cho một tướng địch, các tướng khác thì chờ họ dùng chiêu trước.
- Người đánh gần trong một đội đánh xa: câu về lối đánh nói rõ việc của mình, không bảo tự cấu rỉa hay thả diều. Tướng nào làm sau cũng dùng chung phần này.
- Bạn đang yếu: phần giao tranh của mọi tướng lao vào, xạ thủ và pháp sư đổi thành đi sau đồng đội, chỉ kết liễu người đã thấp máu. Trước đây câu này y như lúc cân sức.
- Mục "Dành chiêu cho ai" chỉ còn việc của đồng đội và chiêu ngắt của mình, vì cách dùng chiêu của mình đã có ở thẻ tướng địch và từng nói khác nhau.
- Trang bị, mọi tướng: món thêm giáp chỉ nêu tên người gây sát thương vật lý (trước đây có lúc nêu Zyra); đã có món giảm hồi máu thì không khuyên món thứ hai.

**Akali đã làm đổi những gì cho cả suite:**
- Đi đường: người đánh gần có chiêu chính hồi rất nhanh thì chiêu mở đầu là chiêu phải trúng mới tới nơi được. Lab nhận ra thêm bốn điều: nội tại chặn chiêu lướt (Vex), tường chắn đạn làm mất chiêu mở đầu, chiêu tàng hình của mình né được chiêu phải chọn mục tiêu, và mốc cấp 5 khi chiêu cuối kết liễu được người mỏng không có chiêu thoát.
- Khống chế ngắn: chiêu làm chậm dưới một giây không còn được tính là giữ chân cho người đi rừng hay cho chiêu nối tiếp của đồng đội.
- Giao tranh: chiêu áp sát bay thẳng được dặn chờ chiêu chắn đạn của Samira, Braum hay Yasuo.
- Cuối trận: tướng dồn sát thương nhanh được dặn hạ xong ai thì rút, vì chiêu của ai, và quay lại đánh ai. Trước đây câu này giống hệt nhau ở mọi trận.
- Chiêu cuối cũng là chiêu thoát: với Ahri, Kassadin hay Xayah, app chỉ nói "không có chiêu thoát" cho lúc trước cấp 5 và dặn gank trước khi họ có chiêu cuối. Chiêu dịch chuyển phải đứng vận (Twisted Fate) không được tính là chiêu thoát.
- Trong trận: lý do của món mua tiếp nêu đúng người mà phần giao tranh đang nhắm; trước đây có lúc mỗi phần nêu một tên.
- Trang bị: món thủ trong bộ lõi đổi theo loại sát thương của địch; món giảm hồi máu không còn bị đòi chắc chắn quá mức.
- Lý do chọn: chỉ tướng đỡ đòn mới được khen "giáp cao, chịu được"; tướng khác có giáp gốc cao thì ghi "khá cao trước".
- Xưng hô: đã chọn xong thì mọi câu, kể cả phần điều kiện thắng và lời nhắc cuối, gọi người chơi là "bạn" và viết hoa ở đầu câu.
- Lối chơi: tướng đánh gần có sức đánh lâu trội hơn hẳn loạt chiêu đầu (Sylas) thì được dặn ở lại giao tranh; tướng có chiêu mở giao tranh thuộc hàng mạnh nhất (Lillia) vẫn nhận việc mở dù gây nhiều sát thương.

**Akshan đã làm đổi những gì cho cả suite** (Akshan là xạ thủ đầu tiên được làm trọn):
- Đi đường: người đánh xa không còn được dặn dùng chiêu thoát duy nhất để cấu rỉa; Corki và Vladimir cũng theo luật này. Gặp người đánh xa thì chờ họ hết chiêu lướt rồi mới áp sát, gặp người đánh gần thì chỉ tiến lên trao đổi.
- Chiêu phải móc vào địa hình (chiêu 3 của Akshan và Camille, từ `anchor` trong Core) không còn được dặn dùng để né.
- Đảo đường: tướng đi đường giữa có chiêu tàng hình để đi lại được chỉ rõ nên sang đường nào, vì ai, đồng đội nào khống chế trước (`roamPlan` trong `lab/lane.js`).
- Hồi sinh đồng đội: Lab chỉ ra ai dễ hạ gục ai nhất, rồi dặn hạ đúng kẻ đó để đồng đội hồi sinh. Tab Trong trận nhắc điều này khi đủ người giao tranh; kém người thì chỉ dặn cách rút.
- Giao tranh của mọi tướng gây sát thương đều từ xa: nêu chiêu chặn được cú lướt để thoát (Poppy, Vex, Taliyah), và nêu ai có thể chắn chiêu cuối khóa mục tiêu từ rất xa (Akshan, Caitlyn). Bạn đang yếu thì câu đầu luôn là đi sau đồng đội.
- Việc của bạn và câu cuối trận của xạ thủ đổi theo hai đội; trước đây mỗi câu giống hệt nhau ở mọi trận. Khi đang mạnh, xạ thủ đã làm xong được nêu bắt ai, bằng chiêu nào và giữ chiêu nào để thoát.

Ba chỗ trong đề và luật được sửa vì ra đề sai. Đề Akshan 37 đòi nhắc hồi sinh lúc kém người, trái luật kém người thì chỉ dặn cách rút (Codex phát hiện khi soát #82). Đề Akshan 16 đòi tên người phải hạ nằm ở nhiệm vụ, trong khi Lee Sin của đội đó áp sát được tuyến sau nên nhiệm vụ đúng là giữ khoảng cách. Luật chung cấm câu "ngừng đánh thường" với tướng dựa vào chiêu nay không áp cho người gây sát thương đều từ xa: hơn nửa sát thương của Akshan đến từ đòn đánh, nên chiêu né đòn đánh của Nilah vẫn phải nhắc.

**Alistar đã làm đổi những gì cho cả suite** (Alistar là tướng hỗ trợ đỡ đòn đầu tiên được làm trọn; phần nào ghi "đã làm trọn" thì chỉ áp cho tướng có trong `DONE`):
- Hai chiêu đi liền nhau: Lab nhận ra người đánh gần có chiêu áp sát rồi khống chế tại chỗ (`chainOf` trong `lab/lane.js`), và chiêu áp sát nào còn đẩy mục tiêu ra xa. Chiêu đẩy đi luôn được nhắc cùng chiêu nối.
- Đường hai người của tướng mở giao tranh đã làm trọn (`botPlan`): bắt ai, chờ chiêu thoát nào, ai chặn được cú áp sát hay che khống chế cho mục tiêu, và khi nào phải giữ chiêu để đẩy Leona, Nautilus hay Pyke khỏi xạ thủ. Người đang bám trên đồng đội như Yuumi không được chọn làm mục tiêu.
- Giao tranh của mọi tướng bảo vệ: hai chiêu khống chế chia cho hai người áp sát, chiêu cuối phải đứng vận của địch (Samira, Katarina) được dành sẵn một chiêu để ngắt. Phần nhiệm vụ, câu giao tranh, bảng mục tiêu và thẻ từng tướng địch cùng theo một cách chia.
- Chiêu tự giải khống chế (Alistar): nêu dành cho chiêu nào của ai. Hất tung, đẩy và kéo không được tính vì lúc đó không dùng chiêu được.
- Cuối trận của người bảo vệ và người mở giao tranh đổi theo hai đội; trước đây câu này giống nhau ở mọi trận.
- Hỗ trợ không còn được dặn tự dọn lính. Hỗ trợ đỡ đòn đang yếu thì đứng cạnh người cần giữ, không mở giao tranh.
- Đã được giao đứng cạnh đồng đội thì không còn câu phối hợp nào chờ bạn áp sát, như câu quả cầu của Orianna.

Một đề được sửa vì ra đề sai. Đề Alistar 11 đòi mọi câu nhắc chiêu 1 và chiêu 2 phải khác nhau khi đổi đối thủ, trong khi câu phối hợp với Jinx nói về đồng đội: hai trận trong đề vẫn là Jinx nên câu đó giống nhau là đúng.

**Ambessa đã làm đổi những gì cho cả suite:**
- Core có thêm hai từ: `aftercast` (lượt lướt của nội tại chỉ có ngay sau khi tung một chiêu khác) và `farthest` (chiêu đi xuyên người đứng trước, trúng tướng xa nhất trên đường chiêu). Hiện chỉ Ambessa dùng; tướng nào có cùng cơ chế thì ghi vào Core là Lab tự hiểu.
- Lướt nhờ nội tại (`flowOf` trong `lab/lane.js`): Lab chọn chiêu ít cần nhất để lấy lượt lướt, dặn lướt sang bên để né chiêu bay thẳng chỉ gây sát thương, và coi chiêu cấm lướt (Poppy, Singed, Taliyah, Vex) là điều phải chờ cả khi đi đường lẫn khi giao tranh.
- Chiêu tự chặn khống chế: dặn dùng đúng lúc chiêu nào của ai sắp trúng. Trước trận, chiêu này chỉ dành cho đối thủ cùng đường và một người trong giao tranh; trong trận chỉ còn một người, ưu tiên tướng địch đang mạnh.
- Chiêu cuối đi xuyên tuyến trước: câu giao tranh nói cách nhắm, đi xuyên qua ai và nối chiêu nào.
- Rút lui, mọi tướng: chiêu khống chế đưa mình tới phía địch không còn được dặn dùng để giữ chân người đuổi theo. Trước đây Ambessa được dặn dùng chiêu cuối lúc đang chạy.
- Bạn đang yếu, mọi tướng đánh gần: không còn được giao mở giao tranh. Luật này trước đây chỉ áp cho hỗ trợ đỡ đòn. Tiêu đề, bảng mục tiêu và câu tranh mục tiêu lớn trong tab Trong trận tính lại theo trạng thái này nên cùng nói một việc (Codex phát hiện khi soát #85).
- Lý do chọn, mọi tướng: không còn vừa khen dễ áp sát vừa chê khó áp sát cùng một đội địch.
- Bạn là người mở giao tranh khi địch lấy mục tiêu lớn: câu dặn nêu tên người đi rừng địch phải buộc rời hang, thay cho câu giống nhau ở mọi trận.

Hai chỗ trong bộ chấm được sửa vì đọc sai chữ, yêu cầu của đề giữ nguyên. Đề Ambessa 9 cấm dặn chờ chiêu 1 của Teemo, nhưng cách tìm chữ lại bắt cả câu nhắc chiêu 1 của Ambessa. Đề về chiêu chặn khống chế nay nhận cả câu nêu chiêu của địch trước chữ "chặn".

**Amumu đã làm đổi những gì cho cả suite:**
- Chiêu khống chế có hai lượt dùng (`twiceOf` trong `lab/lane.js`): Lab giao cho lượt thứ hai đúng một việc, ngắt một chiêu phải đứng vận hoặc bắt lại người vừa lướt đi. Janna cũng có cơ chế này; bẫy và chiêu phải đủ điều kiện mới khống chế thì không tính.
- Người đi rừng tới gank (`raidPlan`, `raidLine`): nói dùng chiêu nào lên ai, chờ chiêu gì của ai (khiên, tường chắn đạn, cấm lướt, chiêu thoát), hoặc để đồng đội có khống chế chắc trúng dùng trước. Câu này thay cho câu viết sẵn của tướng và câu "Theo dõi … ở phía đối diện". Trong các tướng đã làm, hiện chỉ Amumu có khống chế cứng dùng để gank.
- Khắc chế về lâu dài nhưng đầu trận yếu hơn hẳn, mọi tướng đi rừng (`lags`): không còn được khuyên chủ động giao tranh từ đầu, câu nói rõ tới mốc nào mới đánh tay đôi. Trước đây Amumu được khuyên chủ động đánh Lee Sin ngay từ cấp 1.
- Mở giao tranh, mọi tướng: câu "Đồng đội đều đánh từ xa, không ai theo kịp" chỉ còn khi cả đội thật sự đánh xa, đồng đội đỡ đòn đánh gần cũng được tính là người theo cùng. Chiêu cuối cần điều kiện mới khống chế (Morgana) không còn bị coi là chiêu chặn được mình giữa đường.
- Người mở giao tranh có chiêu cuối khống chế cả nhóm: câu giao tranh nêu thêm một người nên trúng cùng lúc. Nội tại làm mục tiêu chịu thêm sát thương phép thì nhắc đánh thường trước khi đồng đội dồn chiêu, chỉ khi đội có nguồn sát thương phép.
- Ngắt chiêu, mọi tướng: chiêu thường phải đứng vận thì dặn ngắt bằng chiêu thường trước, giữ chiêu cuối cho việc lớn hơn.
- Core: tầm chiêu cuối của Jhin ghi lại là rất xa, nên không ai còn được dặn ngắt chiêu này bằng chiêu khống chế tầm gần.
- Trong trận, người mở giao tranh gặp tướng địch đang mạnh: câu "Nên làm" nói giữ chiêu nào để ngắt, hoặc lúc nào khống chế không có tác dụng (Olaf).

Năm đề được sửa vì ra đề sai. Đề chung cho tướng đi rừng lệch vị trí chỉ dò chữ "rừng", nay nhận lộ trình nêu bùa bắt đầu và đường nên gank. Đề Amumu 16 và 17 đòi chiêu của Poppy, Yasuo, Samira hay Braum phải nằm ở phần giao tranh, trong khi màn hình nói mỗi điều một lần và có trận đã nói ở phần gank hoặc phần rủi ro. Đề 24 đặt trước đội địch có hai điều phải nói trước, nay đặt trước đội địch không có chiêu thoát. Đề 41 đòi câu bắt Ashe nằm ở "Nên làm", trong khi khối giao tranh ngay dưới đã nói.

**Annie đã làm đổi những gì cho cả suite:**
- Core có thêm hai từ: `loaded` (khống chế tích sẵn ở nội tại, chiêu gây sát thương kế tiếp mang theo) và `loadult` (chiêu cuối cũng mang theo được). Annie có cả hai, Vex có từ đầu. Tướng nào có cùng cơ chế thì ghi vào Core là Lab tự hiểu.
- Đi đường (`loadOf` trong `lab/lane.js`): Lab nói tích sẵn nội tại rồi khống chế bằng chiêu nào, trước lúc đối thủ kịp dùng chiêu thoát nào, hoặc giữ cho đúng lúc đối thủ dùng chiêu nào để áp sát. Tường chắn đạn chỉ cản chiêu là đạn bay nên Lab đổi sang chiêu không bị cản.
- Giao tranh: chiêu cuối mang theo khống chế thì nêu hai người nên trúng cùng lúc. Mục tiêu không có chiêu thoát và mình không có chiêu lướt thì dặn Tốc Biến rồi chiêu cuối. Nhiều người áp sát thì khống chế dành cho họ. Chiêu cuối có lượt sau hất tung thì lượt đó để ngắt chiêu cuối phải đứng vận.
- Gank: người có khống chế tích sẵn dùng trước, vì chiêu này chắc trúng.
- Rút lui, mọi tướng: chiêu tăng tốc dùng được cho đồng đội cũng được tính là chiêu để tự chạy (Annie, Karma, Senna, Seraphine và một số tướng khác). Trước đây các chiêu này bị bỏ qua.
- Phối hợp, mọi tướng: chiêu cuối là bẫy đặt sẵn (Teemo, Thresh) không còn được gọi là chiêu nối tiếp khống chế cả nhóm. Điểm đo trên 216 cặp phối hợp đã biết tăng từ 0,727 lên 0,728.

Một đề được sửa vì ra đề sai. Đề Annie 24 đòi câu phối hợp với Miss Fortune khi trong đội có Ornn, trong khi chiêu cuối của Ornn khống chế cả nhóm chắc hơn và chính Annie nối theo; nay đề dùng đội không có ai khác khống chế được cả nhóm.

**Ashe đã làm đổi những gì cho cả suite:**
- Chiêu cuối khống chế bắn từ rất xa (`bowOf`): mỗi trận Lab chỉ giao cho nó một việc trong giao tranh. Địch có chiêu cuối phải đứng vận thì giữ lại để ngắt, và chờ chiêu chắn đạn của người đó trước (Samira). Nhiều người áp sát được, hoặc không ai bảo vệ, thì giữ cho người áp sát. Còn lại thì bắn trước vào mục tiêu mỏng, nêu tên người dễ đứng chắn. Phần rủi ro không còn dặn giữ chiêu này để tự vệ khi nó đã có việc khác.
- Trước giao tranh, chiêu này có hai mốc từ cấp 5: bắt ai ở đường mình (chờ khiên, tường chắn đạn hay chiêu thoát nào), và bắn sang đường nào khi rừng nhà gank ở đó. Nami, Maokai có chiêu tương tự nhưng tầm ngắn hơn nên khi làm tới chỉ có mốc thứ nhất.
- Đòn đánh nào cũng làm chậm (`chill`): được dặn vừa lùi vừa bắn trước tướng đánh gần không có chiêu lướt, trừ người xóa hoặc miễn làm chậm (Garen, Olaf).
- Người đánh xa gặp hỗ trợ áp sát rồi khống chế ngay (Leona, Alistar): câu đầu tiên là giữ khoảng cách khi chiêu áp sát còn, thay vì nói về lượng giáp của họ.
- Đường Rồng: hai đối thủ cùng không có chiêu thoát thì gộp thành một câu, và hỗ trợ địch không còn bị gọi là "tiến lên ăn lính". Người còn chiêu thoát vẫn được nhắc chờ chiêu đó dù đã có câu về người đi cùng.
- Chiêu soi từ xa (`scoutOf`): dặn soi lối nào trước mục tiêu đầu tiên và để tìm ai.
- Chiêu phản đạn của Mel nay được tính là chiêu làm hỏng khống chế là đạn bay.
- Chiêu cuối đã được giao việc thì câu giao việc luôn nằm trong ba câu giao tranh được hiện, dù có lời cảnh báo quan trọng hơn (Codex tìm ra ở đội không có người đỡ đòn gặp Skarner và Miss Fortune).
- Đường Rồng, mọi tướng: câu dặn đẩy lính rồi tới hang nay nêu tên hỗ trợ đi cùng, câu cắm mắt nêu tên người đi rừng của địch, vì hai câu cũ giống nhau ở hơn sáu phần mười số trận.

Các chỗ sửa trong bộ đề: đề 13 đặt Orianna ở cả hai đội, là trận không thể có, nay đội địch dùng Veigar (cả các đề khác cùng đội hình này). Đề 16 và 28 cũng để một tướng ở cả hai đội, nay thay bằng Jhin và Veigar. Đề 17 đạt nhầm vì đọc chiêu cuối của Soraka thành của mình, nay loại chiêu cuối của người khác ra. Đề 21 trượt vì bộ chấm coi dấu chấm trong "Dr. Mundo" là hết câu. Đề 9 trượt vì câu về chiêu của Lulu bị đọc thành chiêu của mình.

**Aurelion Sol đã làm đổi những gì cho cả suite:**

- Chiêu chính phải đứng vận (`streamOf`, hiện có Aurelion Sol và Fiddlesticks): Lab nói chiêu nào của đối thủ ngắt được nó (`cutOf`, chiêu thường trước, không có mới tới chiêu cuối; trói chân không ngắt được), chiêu nào của mình giữ mục tiêu lại trong tầm, và đối thủ rời tầm bằng gì. Không trúng chiêu trong chốc lát mà vẫn đứng nguyên chỗ, như chiêu 2 của Mel, thì chưa tính là rời tầm.
- Đối thủ áp sát bằng một chiêu thì chiêu lướt dài để lùi được giữ cho đúng chiêu đó, không bao giờ dùng để lao vào.
- Giao tranh: chờ chiêu ngắt đáng ngại nhất của cả đội địch rồi mới đứng vận. Đồng đội khống chế cả nhóm là lúc vận chiêu an toàn nhất, nên câu phối hợp nói đúng điều đó thay vì bảo nối chiêu cuối.
- Chiêu cuối khống chế cả nhóm từ xa mà không phải khống chế chính (`bombJob`, cả Seraphine và Zyra khi làm tới): mỗi trận một việc, là ngắt chiêu cuối phải đứng vận, chặn hai người cùng áp sát, hoặc trúng mục tiêu cùng một người mỏng nữa.
- Mọi tướng: chiêu cuối đã có việc riêng thì câu phối hợp, mục cách thắng và lời nhắc cuối không giao thêm việc nối theo đồng đội (`bond` trong `why.js`). Phần rủi ro khi đó dặn giữ chiêu lướt để thoát, nếu có, thay vì giữ khống chế.
- Mục cách thắng của người phải đứng vận chiêu chính nay nói đứng cạnh ai, tránh ai hay hạ ai, thay cho một câu giống nhau ở mọi trận.
- Việc của chiêu cuối luôn nằm trong ba câu giao tranh được hiện: trước đó gần một nửa số trận của Aurelion Sol không nói dùng chiêu cuối lúc nào. Địch có lá chắn chặn khống chế (Morgana) thì câu này dặn luôn chờ lá chắn đó.
- Chiêu lùi khi bị áp sát chỉ dành cho một tướng địch trong các thẻ từng người. Chiêu kéo từ xa (Aatrox, Blitzcrank) không còn được gọi là chiêu áp sát.
- Người phải đứng vận chiêu dùng khống chế để giữ mục tiêu, nên việc chặn kẻ áp sát đầu tiên là của đồng đội.
- Trong trận, người phải giữ mục tiêu để đứng vận chiêu cũng được nhắc lúc nào khống chế không có tác dụng (Olaf). Đang yếu thì không dặn kéo người áp sát về phía mình.

Một đề được sửa vì chấm nhầm: đề 12 đọc "Zed dùng W áp sát" thành bảo mình lao vào, nay chỉ tính câu bảo mình dùng chiêu 2. Ngoài bộ đề, câu viết sẵn cho cặp Aurelion Sol và Ahri nay nói vì sao phải đứng sau lính: chiêu 3 của Ahri ngắt được chiêu 1.

**Aurora đã làm đổi những gì cho cả suite:**

- Core có thêm bốn từ. `recoil`: lướt ngược hướng nhắm (chiêu 3 của Aurora và Caitlyn). `recall`: chiêu có lượt hai do mình bấm. `anyhit`: nội tại tính cả chiêu lẫn đòn đánh thường. `arena`: chiêu cuối tạo vùng giao tranh. `takedown`, trước chỉ dùng cho trang bị và ngọc, nay ghi thêm cho chiêu lướt hồi lại khi hạ gục (Aurora, Akshan, Kha'Zix, Samira, Tristana).
- Chiêu lướt lùi không bao giờ được dặn để áp sát. Chiêu loại này mà làm chậm mạnh thì dành cho lúc người đánh gần dùng đúng chiêu lao tới (`kick`; chiêu nhảy tường của Talon không tính) và không được giao thêm việc né, và khi rừng nhà tới gank thì để đồng đội khống chế trước, vì nó không chắc trúng như chiêu lướt tới.
- Đối thủ không có chiêu thoát thì Lab nói cách đánh đủ ba đòn cho nội tại (`trio`). Đòn ở giữa là chiêu 3, hoặc đòn đánh thường khi chiêu 3 đã dùng để né.
- Chiêu lướt hồi lại khi hạ gục (`renew`): phần cuối trận và lúc bạn đang mạnh nói hạ xong thì chuyển sang ai.
- Chiêu cuối tạo vùng có một việc mỗi trận như mọi chiêu cuối đánh cả nhóm (`bombJob`): trúng mục tiêu cùng một người mỏng nữa, hoặc dùng khi hai người cùng áp sát.
- Câu viết sẵn nói Aurora "giam" địch bằng chiêu cuối là sai: địch ra vào vùng chỉ bị làm chậm. Đã sửa cả câu của mình lẫn câu khi gặp Aurora.

Năm đề được sửa vì chấm nhầm. Đề 12 và 13 đạt nhầm nhờ đọc chiêu cuối của Orianna hay Soraka thành của mình, nay chỉ tính câu bảo mình dùng chiêu. Đề 5 đòi đủ cả chiêu 3, nhưng chiêu này có khi đã dùng để né, lúc đó đòn đánh thường thay chỗ. Đề 19 bỏ sót chiêu cuối của Ahri, cũng là chiêu thoát. Đề 23 đọc nhầm tên tướng ở dòng tiêu đề của lời nhắc cuối.

**Soát lại 11 tướng chữ A (ngày 01/01/2027).** Đọc lại toàn bộ câu app hiện cho Aatrox, Ahri, Akali, Akshan, Alistar, Ambessa, Amumu, Annie, Ashe, Aurelion Sol và Aurora trên nhiều trận, rồi kiểm từng chỗ nghi sai với Core. Lỗi thật được sửa bằng luật chung, mỗi lỗi có đề trong `app/tests/sense.test.mjs`. Trang bị không nằm trong lần soát này.

- Nói nhầm vai: cách thắng của đội địch từng dặn người chơi và gọi đội ta là "địch"; lời dặn của đội bảo đồng đội để người chơi lại một mình.
- Chờ nhầm chiêu: Yone thoát bằng chiêu 3 chứ không phải lượt lướt có điều kiện của chiêu 1; không nói địch "không còn chiêu để áp sát" khi còn chiêu lướt khác (`chase`); khiên chặn khống chế chỉ phải chờ khi khống chế của mình đáng kể (`firm`); người đứng vận chiêu không chờ chiêu hồi dưới bốn giây, và chỉ cần đứng ngoài tầm chiêu cuối ngắn hơn tầm của mình (`outranged`); bẫy đặt sẵn không phải chiêu để né; khống chế chọn mục tiêu ra ngay (Annie) không phải chờ chiêu thoát; khống chế có hai lượt (Amumu) để dành lượt sau cho chiêu thoát.
- Chiêu cuối bắn từ xa (Ashe) chờ chiêu cuối của mục tiêu nếu chiêu đó né được (Xayah). Chiêu cuối của Akshan chờ tường chắn đạn.
- Đối thủ chặn được lướt (Taliyah, Poppy, Singed) thì cũng chặn chiêu phải trúng mới lướt tới (Amumu), và không gọi gank bằng chính chiêu lướt đó.
- Một chiêu một việc trong trận: chiêu chặn khống chế dành cho đúng một chiêu của địch (Ambessa), chiêu tự giải của Alistar không còn được viết như chiêu giải cho đồng đội, chiêu dùng để mở giao tranh không đồng thời được giữ để đỡ cho ai, chiêu cuối của Annie đã giao việc thì không dặn giữ để tự vệ.
- Lúc mạnh: câu đi bắt phải chờ đúng chiêu mà khối giao tranh dặn tránh (`mind`), mục tiêu tự lao vào thì không dặn đuổi theo, người đang ở lại giữ đồng đội thì vẫn ở lại.
- Khống chế của đồng đội mà đứng vận chiêu theo được thì tính loại khống chế: không đánh thức mục tiêu đang ngủ, không đánh mục tiêu đang miễn sát thương.
- Kết ước của Kalista (`oath` trong Core) chỉ tính cho người đi cùng đường, ở cả hai đội. Giảm sát thương một hướng của Pantheon không còn tính là chặn khống chế.
- Aurelion Sol, Teemo và Ziggs có chiêu lướt nên bỏ thẻ "không có chiêu cơ động".
- Hang hẹp chỉ tính chiêu cuối khống chế thật, mạnh nhất đứng trước. "Khó đẩy lính" chỉ nói khi đối thủ dọn lính nhanh hơn. "Mối đe dọa lớn nhất" chỉ dùng cho đúng người đó. Tướng mạnh về cuối trận mà đã mạnh thì không còn lời dặn gây áp lực từ đầu trận. Tướng có chiêu soi bản đồ vẫn được nhắc Mắt Kiểm Soát.

**Soát lại 8 tướng chữ B và C (ngày 02/01/2027).** Cùng cách với lần soát chữ A, cho Bard, Blitzcrank, Brand, Braum, Caitlyn, Camille, Cho'Gath và Corki, cũng trừ trang bị. Ghi được 149 lỗi thật: 148 lỗi sửa ở đây, 1 lỗi (Darius đi gank mở bằng chiêu 2 thay vì chiêu kéo) đã hết nhờ phần chữ D. Mỗi lỗi có đề trong `app/tests/sense.test.mjs`. Hầu hết là luật chung nên lời khuyên của các tướng khác cũng đổi.

- Một chiêu một việc, xét cả trận chứ không riêng từng khối. Chiêu dùng để mở giao tranh thì không còn được giữ để ngắt; chiêu giữ để ngắt thì câu đầu trận, thẻ địch và tab Trong trận không dùng lên người khác (`spent` trong `play.js`, `cutFor` trong `lab/now.js`); chiêu cuối đã giữ cho người áp sát thì không dặn cách dùng lên người khác. Chiêu đồng đội dùng để mở giao tranh thì đi trước chiêu của mình (`opensFirst`).
- Một người cần giữ ở mọi chỗ. Nhiệm vụ, cách thắng, bảng mục tiêu, câu vị trí và dòng "Khi bị tấn công" cùng nêu một người (`keptOf` trong `team.js`). Người tự lao vào thì đi cùng, không "đứng cạnh"; riêng hỗ trợ tăng tốc độ đánh vẫn theo sau Master Yi.
- Lối đánh và cách thắng khớp với nhiệm vụ: đội đánh xa không hứa áp sát, người mở giao tranh không chờ mục tiêu thấp máu, tướng đỡ đòn không bị gọi là "mỏng". Nhãn trong bảng mục tiêu lấy từ Lab.
- Người áp sát: chiêu chỉ dùng để kết liễu (Darius) không tính là áp sát; chiêu chỉ lướt khi đủ điều kiện (chiêu 1 của Yone) cũng không; chiêu chỉ nhảy về đồng đội (Braum) không phải chiêu lao vào. "Địch khó áp sát" chỉ nói khi bảng mục tiêu cũng không ghi ai áp sát được.
- Chờ đúng chiêu: chiêu chặn khống chế, tường chắn đạn, phản đạn, chiêu né, chiêu bất tử và chiêu cứu mạng (Kayle) đều được chờ hoặc nhắc. Chiêu không cản được chiêu của mình thì không phải chờ (chiêu 3 của Thresh trước chiêu kéo).
- Yuumi đang bám thì không nhắm được: không bảo bắt, ngắt hay chờ Yuumi áp sát, chỉ nói đánh người được bám (`rideLine`).
- Chiêu cuối của Kalista chỉ tính cho người đi cùng đường Rồng. Kalista đi đường khác thì chiêu này không là khống chế, không cứu ai và không phối hợp với ai (`sworn`). Người đi cùng được nói rõ là chính mình bị kéo về rồi đưa vào địch.
- Bẫy đặt dưới đất không mở đầu cho đồng đội. Hai điểm còn bỏ ngỏ nay chốt: mục tiêu đứng yên thì đặt bẫy ngay dưới chân, mục tiêu còn di chuyển (hoảng sợ, mê hoặc, biến hình) thì đặt trước hướng đi (`DRIFT`); chiêu cuối của Yunara bật biến hình 15 giây rồi mới lướt được nên không phải chiêu thoát để chờ. Cả hai ghi là giả định trong `core/README.md`.
- Olaf ở cùng đường: từ cấp 5 nêu rõ chiêu nào phí khi Olaf miễn khống chế (`numbLine`).
- Lý do chọn, khắc chế và phối hợp chỉ nói điều đúng với đường đang đi: lý do về đi đường không hiện cho hai tướng khác đường, lời về Trừng Phạt không hiện cho người không đi rừng. Đội địch phối hợp thì câu chữ gọi đúng "đội ta".
- Thẻ viết sẵn chỉ dặn việc bộ chiêu đang chơi làm được (`doable`, `withDeed` trong `why.js`).
- Tướng người dùng tự thêm, chưa có trong Core, không còn làm hỏng bước Sẵn sàng.
- Kết luận giao tranh được dùng lại trong cùng một trận thay vì tính lại cho từng thẻ địch: bước Sẵn sàng tính nhanh hơn trước lần soát khoảng một phần ba, lời khuyên không đổi.

Trọng số của `meet.js` tính lại sau khi luật đổi, đo trên cặp khắc chế và phối hợp đã biết (`lab/bench.mjs`): xếp hạng khắc chế 0,704 giữ nguyên, điểm app hiện 0,727 thành 0,728, số cặp đúng chiều 387 thành 386 trên 500, phối hợp 0,742 thành 0,743. Các thay đổi này nhỏ hơn khoảng tin cậy.

Chín đề cũ bị hỏng vì các bản sửa lẻ, mỗi bản chưa chạy toàn bộ đề; tám đề đạt lại sau khi sửa luật. Một đề (Camille 40) chấp nhận thêm lời chờ chiêu cuối của Malphite nằm ở phần cuối trận. Hai luật chung trong `app/tests/own.mjs` nới cho đúng nghĩa: chờ Sivir dùng chiêu chặn không có nghĩa là Sivir còn đường thoát, và "Đồng đội cấu rỉa từ xa trước, bạn vào bắt …" là đi cùng đội.

Luật "cả đội đánh từ xa" trong `app/tests/own.mjs` cũng được sửa: mục "Cách thắng của địch" kể việc của địch nên không tính là lời dặn cho người chơi. Trước đây luật đạt chỉ vì mục đó nói nhầm vai.

Bỏ thẻ `immobile` sai làm lộ ra ba luật suy điều khác từ thẻ đó, nay dùng đúng dữ kiện: tướng mỏng đánh xa không cơ động được cảnh báo khi có từ ba người áp sát, đánh gần hay xa xét theo thẻ `ranged`, và lý do chọn mục tiêu nêu chiêu thoát của mọi tướng mỏng.

Đề Ambessa 29 được sửa: nó đòi phần đi đường của Aatrox phải chờ chiêu 2 của Ambessa, nhưng chiêu 1 của Aatrox chỉ hất tung trong chốc lát và vẫn gây đủ sát thương qua khiên. Lời nhắc này nay nằm ở phần giao tranh, lúc dùng chiêu 2 của Aatrox.

Sửa luật khắc chế nên tính lại trọng số bằng `lab/fit.mjs`. Trên 111 cặp khắc chế để riêng, xếp hạng 0,650 thành 0,659 và đúng chiều 0,694 thành 0,685; trên 216 cặp phối hợp, xếp hạng 0,728 thành 0,729.

### Song song chặng 8: CSE, khắc chế và phối hợp (bắt đầu ngày 01/01/2027)

Chủ dự án giao ngày 01/01/2027: nghiên cứu, sửa và kiểm định phần tướng gặp tướng (`lab/meet.js`) và phần phối hợp (`lab/pair.js`), chạy song song với chặng 8, không thay chặng 8. Mốc đầu `56336fc` (#97): 365/500 và 76/111 đúng chiều, thứ hạng 0,7039 và 0,6608, phối hợp 0,7288. Đích nghiên cứu, không phải điều kiện: đúng chiều 0,85 và 0,80, thứ hạng 0,80 và 0,75, phối hợp 0,80.

**Giao thức kiểm định, ghi trước khi mở số liệu trận:**

- *Nhóm phát triển:* 389 cặp không thuộc nhóm cất riêng, cộng 108 cặp phối hợp (đã đọc hết từng cặp nên không còn nhóm nào sạch để kiểm định phối hợp). Được soi từng cặp.
- *111 cặp cất riêng:* chỉ đọc số gộp, không đọc từng cặp, và chỉ đọc lại một lần khi đã chọn xong mô hình. Nhóm này đã được xem qua nhiều phiên bản nên chỉ còn là phép kiểm hồi quy.
- *Số liệu trận của Liên Minh Huyền Thoại trên máy tính (League PC):* ba bộ công khai, 447.301 trận xếp hạng. Không phải Tốc Chiến: chỉ dùng để kiểm hướng của cơ chế chung, không ghi vào Core và không đưa dòng trận nào vào repo. Lợi thế của một cặp là phần lệch so với mức mà sức mạnh riêng của mười tướng trong trận dự đoán, tính theo logit, kèm trọng số theo số trận. Bỏ trước Norra (không có trên máy tính) và Skarner (làm lại giữa bộ số liệu 2024).
- *Khối niêm phong:* mọi cặp có ít nhất một tướng trong khoảng một phần năm số tướng, chia bằng `mix(tên + "#cse") % 5 === 0`. Không dùng khi khớp hay chọn mô hình. Mở một lần ở cuối.
- *Phần cả đội* (`lab/team.js`, cân bằng sát thương, trùng vai): bộ 2024 để phát triển, hai bộ 2025 và 2026 chỉ mở một lần để xác nhận sau khi đã chọn công thức. Riêng dấu của từng đặc điểm theo cặp đã nhìn thấy trên cả ba bộ ở phần không niêm phong.
- *Tốc Chiến:* mẫu trang WRstats rút ngẫu nhiên trước, đọc tay từng trang trong giới hạn điều khoản của họ, sau khi đã chọn xong mô hình. Chỉ dùng để chấm, không dùng để khớp và không chép bảng vào repo.
- *Chọn mô hình:* kiểm tra chéo theo tướng trên nhóm phát triển và phần không niêm phong. Khoảng tin cậy lấy mẫu lại theo cả hai tướng. Mô hình mới phải hơn bản đang chạy ở phép so cặp đôi, không làm hỏng Yi Lab và các bộ đề cũ. Không hơn thì giữ bản cũ.

**Kết luận (01/01/2027):** phần khắc chế và phần phối hợp giữ nguyên, vì không phương án nào được chứng minh là hơn bản đang chạy. Phần cả đội có hai luật mới được xác nhận và đã vào app. Chưa đạt đích nghiên cứu nào ở trên.

**Thước đo.** `node lab/bench.mjs` nay in thêm khoảng tin cậy 95% lấy mẫu lại theo cả hai tướng của cặp, số đo trên đúng điểm app dùng khi chọn và cấm (`shown`), và hai cách chống thiên lệch của bảng: mốc chỉ đếm số lần được ghi (`listing`), thứ hạng chỉ so với tướng được ghi nhiều ngang nhau (`even`). `node lab/trace.mjs` soi từng cặp của nhóm phát triển và xếp nguyên nhân sai.

| Mốc `56336fc`, không đổi sau đợt này | Đúng chiều | Thứ hạng | So với tướng được ghi ngang nhau |
|---|---:|---:|---:|
| 500 cặp | 0,730 (0,647 đến 0,797) | 0,704 (0,651 đến 0,752) | 0,642 |
| 111 cặp cất riêng | 0,685 (0,518 đến 0,824) | 0,661 (0,558 đến 0,754) | 0,615 |
| 500 cặp, trên điểm app dùng | 0,774 | 0,727 | 0,627 |
| Chỉ đếm số lần được ghi, không đọc chiêu | 0,735 | 0,780 | 0,500 |

- Bảng khắc chế thiên về tướng quen thuộc: chỉ đếm đã đạt thứ hạng 0,780, cao hơn Lab. Vì vậy thứ hạng 0,80 trên bảng này không chứng minh Lab hiểu khắc chế hơn, và không nên dùng làm đích.
- 100 cặp sai của nhóm phát triển: 42 do trừ mức thường của tướng, 29 thiếu tương tác, 13 sai trọng số, 13 là lợi thế theo thời điểm, 3 không rõ. Cách xếp này dựa vào từ khóa trong câu lý do nên chỉ là gần đúng.

**Khắc chế: có một bản mới, đã loại.** Bản đó khớp trọng số trên đúng điểm app dùng, thêm né chiêu định hướng và giảm sát thương vật lý, bỏ ba điều `evade`, `outrange`, `dive`. Mã nằm ở commit `b4f27af` của nhánh.

| Mới trừ cũ | Chênh lệch | Khoảng 95% |
|---|---:|---:|
| 389 cặp phát triển, đúng chiều (đã dùng để khớp) | +0,046 | −0,010 đến +0,102 |
| 111 cặp cất riêng, đúng chiều | +0,009 | −0,115 đến +0,133 |
| 111 cặp cất riêng, đúng chiều trên điểm app dùng | +0,036 | −0,047 đến +0,127 |
| League PC không niêm phong, tướng đối đầu, điểm phần trăm thắng mỗi độ lệch chuẩn | +0,048 | −0,02 đến +0,11 |
| League PC niêm phong, tướng đối đầu | +0,004 | −0,07 đến +0,10 |
| League PC niêm phong, khác đường | −0,017 | −0,06 đến +0,02 |

- Theo giao thức thì giữ bản cũ. Khối niêm phong và 111 cặp đã mở, lần sau không còn là phép kiểm độc lập.
- Bản cũ vẫn có tín hiệu thật trên khối niêm phong: +0,44 điểm phần trăm thắng mỗi độ lệch chuẩn khi đối đầu (0,03 đến 0,81), +0,23 khi khác đường (0,08 đến 0,38).
- Khắc chế nhỏ hơn cảm giác: sau khi trừ sức mạnh riêng, một cặp cùng đường lệch thật khoảng 1,8 điểm phần trăm ở đường Baron, 1,5 ở đường giữa, 0,8 ở đường Rồng và hỗ trợ. Các cặp trong bảng khắc chế lệch trung bình khoảng 0,8.
- Đã thử và loại: mô hình thống kê trên 36 chỉ số (tương quan 0,13 khi gặp tướng lạ, Lab khoảng 0,20), khớp kèm số liệu trận, trọng số riêng theo đường, bộ chiêu theo đường, chống thiên lệch bằng trọng số nghịch.

**Phối hợp: giữ nguyên.** Bỏ thử từng luật thì không luật nào gây hại. Luật "tăng tốc chạy cho đồng đội đánh gần" có dấu dương nhưng khoảng tin cậy còn chứa 0 (cùng đường −0,27 đến +2,58; khác đường −0,15 đến +0,77), nên chưa đưa vào. Lúc đó 13 cặp trong bảng chưa có luật nào giải thích.

**Cả đội: hai luật vào app** (`lab/team.js`).

- *Cân bằng sát thương:* thay ngưỡng cũ bằng đường cong 43 × (tỉ lệ sát thương phép − 0,45)². Hệ số khớp trên bộ 2024 là 54, hai bộ xác nhận chỉ cho 0,79 mức đó nên lấy 43. Với 54, một test sẵn có cũng lỗi: khi đội thiếu người đỡ đòn hay mở giao tranh, gợi ý phải bù được ít nhất 65% chỗ thiếu. Mức 43 đạt 238/365, bằng bản cũ. Đội càng lệch thì người bù càng đáng, người làm lệch thêm càng bị trừ.
- *Đánh gần:* tướng đánh gần thứ tư bị trừ.
- *Khi chưa đủ đồng đội:* người chưa chọn được tính như người trung bình. Nếu bỏ qua họ, hai người đầu cùng loại sát thương đã bị coi là cả đội lệch, và một điểm chỉ còn đáng 0,34 điểm phần trăm thắng. Với cách tính này, một điểm đáng khoảng 1,0, 1,1 và 1,2 khi biết hai, ba và bốn đồng đội (bộ 2024). Hai bộ còn lại gộp: +0,75 khi biết hai (z 1,4, chưa chắc) và +0,59 khi biết ba (z 2,0).

| Điểm phần trăm thắng ứng với một điểm của app | 2024 (phát triển) | 2025 và 2026 (xác nhận) |
|---|---:|---:|
| Cân bằng sát thương | +1,23 (z 7,5) | +1,00 (z 4,0) |
| Đánh gần | +1,63 (z 3,9) | +1,39 (z 2,4) |
| Các luật có sẵn | +0,50 (z 3,5) | +0,54 (z 2,8) |

- Gói mở để xác nhận có bốn luật. Hai luật không lặp lại nên đã bỏ: người đỡ đòn thứ ba (z 4,4 ở 2024, 0,3 khi xác nhận) và đội toàn tướng đánh xa (z 2,4 và −0,6). Giao thức không ghi trước là xét từng luật, và số trong bảng được tính lại trên chính các bộ đã mở, sau khi bỏ hai luật đó và giảm hệ số.
- Dùng 123.792 trận có đủ mười tướng mà Core biết. Nguồn: EUW 2024 của renecotyfanboy (MIT), NA 2025 của californianbill (CC0), 16.18 của JavierVeny (CC BY 4.0). Đây là League PC, chưa kiểm được trên trận Tốc Chiến.

**Gợi ý nghiêng về tướng đang mạnh** (chủ dự án chọn ngày 01/01/2027, với điều kiện cách này hợp lý hơn; `STRONG` và `FIT` trong `app/src/pick.js`). Điểm khắc chế và phối hợp từng được tính nặng gấp ba tới sáu lần mức ảnh hưởng thật so với khoản tỉ lệ thắng. Nay tỉ lệ thắng, tăng giảm của bản cập nhật và tướng tủ nặng gấp 2,5 lần so với trước, tính trên phần hợp trận (khắc chế, phối hợp, đội hình).

- *Kiểm trên trận thật:* mỗi đội lấy ngẫu nhiên một người, chấm khi đã biết cả mười tướng, rồi xem bên điểm cao hơn có thắng không. Bảng tỉ lệ thắng lấy từ các trận khác. Độ chính xác (AUC, 0,5 là đoán mò) trên 123.792 trận League PC: cách cũ 0,5200; 2,5 lần 0,5232; 4 lần 0,5240; chỉ nhìn tỉ lệ thắng 0,5192; chỉ nhìn hợp trận 0,5156. Chênh lệch của mức 2,5 so với cũ là +0,0032 (+0,0022 đến +0,0044).
- *Giới hạn:* phần hơn đến từ bộ 2024 (+0,0046). Hai bộ nhỏ hơn không hơn không kém: +0,0008 (−0,0014 đến +0,0030) và +0,0002 (−0,0030 đến +0,0033). Mức hợp nhất nằm khoảng 2 tới 6 tùy bộ, nên lấy gần đầu nhẹ. Chưa có trận Tốc Chiến để kiểm.
- *Tướng đang mạnh ở Tốc Chiến có giữ được sức mạnh không:* so hai bảng Tencent ngày 23 và 27/12/2026, 181 dòng tương quan 0,75. Trong 33 tướng từng thắng trên 51,5%, 30 tướng vẫn trên 50%. Hai bảng chỉ cách bốn ngày và có thể chung một phần số trận.
- *Gợi ý đổi ra sao:* trên 400 lượt chọn, tướng đứng đầu hơn mức 50% trung bình 1,61 điểm (trước là 0,87), 56% khắc ít nhất một địch (trước là 69%). Chỗ thiếu của đội được bù 245/365 (trước là 238). Số tướng khác nhau từng đứng đầu giảm, nhiều nhất ở đường giữa: 11 còn 5.
- *Không đổi:* bước cấm, phần đoán lượt địch và câu lý do. Ai muốn nghiêng về hợp trận thì chọn mức "Thấp" ở "Mức ưu tiên tỉ lệ thắng": phần tỉ lệ thắng khi đó gần bằng mức cũ.

**Hai cách phối hợp chủ dự án xác nhận trong game** (01/01/2027): khống chế của đồng đội cộng dấu cho Kai'Sa nên R có mục tiêu (`teammark`, luật `mark`), và Yasuo nối được R sau R của Diana (`airborne`). Lab xếp hạng bảng phối hợp từ 0,728 lên 0,742. Hai cặp này nằm trong 13 cặp chưa có luật nào giải thích, nên mức tăng không phải phép kiểm độc lập.

**Phát hiện để ngỏ:**

- Khoản "chọn sớm dễ bị khắc" đếm theo bảng. Số cặp được ghi chỉ tương quan 0,13 với mức dao động thật của tướng, nên khoản này yếu.
- Chưa đọc mẫu WRstats. Một trang có khoảng 11 cặp, trung vị 222 trận. Muốn thấy được hiệu ứng cỡ 0,3 điểm phần trăm cần khoảng 800 cặp, tức hơn 70 trang, mà điều khoản của họ cấm thu thập tự động hàng loạt. Đọc vài trang thì không kết luận được gì.

**Tiếp theo cho CSE:** cần số liệu cặp tướng của chính Tốc Chiến, kèm số trận (xin WRstats một bản xuất qua trang liên hệ của họ là cách rõ nhất). Chưa có nguồn đó thì không khớp lại phần khắc chế.

#### CSE II, P0/P1 (02/01/2027)

- **P0 — dữ liệu:** [#116](https://github.com/khoa412729/Rift-suite/pull/116) đã gộp (`6086a2b`, CI 10/10). Kiểm kê 26 bảng hiện có và 20 đầu mối nguồn; bảng Tencent có 185 dòng/139 tướng nhưng không có mẫu số, không đủ làm bộ kiểm độc lập về cặp tướng. [Danh mục nguồn](../lab/research/SOURCES.md), [công cụ nhập](../lab/research/acquire.mjs) và [kiểm kê](../lab/research/inventory.mjs) hỗ trợ nhập CSV/JSON được phép, kiểm schema, khử trùng, ghi xuất xứ và snapshot; 11 kiểm thử. Tách quyền sử dụng và tập kiểm định độc lập. Chưa thu được dữ liệu cặp tướng có mẫu số và quyền dùng mới. Cần nhà cung cấp như WRstats cấp bản xuất hợp lệ; chưa liên hệ, không thu thập tự động.
- **P1 — CSE Research II:** [#117](https://github.com/khoa412729/Rift-suite/pull/117) đã gộp (`df2d136`, CI 10/10); [báo cáo thí nghiệm](../lab/research/CSE2-2027-01-02.md), [thử chuẩn hóa](../lab/research/normalization.mjs), [audit theo bối cảnh](../lab/research/context-audit.mjs), 7 kiểm thử. Tái hiện baseline: 366/500 đúng chiều, thứ hạng 0,704501; 77/111, 0,666620; điểm app hiện 385/500 và 75/111; phối hợp 0,748378. Trên 389 cặp phát triển raw 0,7995 so với edge 0,7429, half-shrink 0,7969, nhưng khoảng tin cậy đối chứng còn chứa 0. Không thay mô hình production.
- Audit 207 hồ sơ theo đường; khi che chiêu cuối 57/500 cặp đổi chiều hoặc hòa, 25/108 cặp phối hợp có trùng mã setup (giả thuyết về cơ chế/trùng đóng góp, chưa là lỗi đã chứng minh); thử 300 draft tổng hợp. Các nhãn cũ và trận PC đã mở chỉ dùng hồi quy/khám phá, không có ground truth Tốc Chiến độc lập mới hoặc bằng chứng cải thiện thực chiến. Chưa tái khớp production.


## Luật giữ hướng

1. Chặng nào cũng phải tới được màn hình của Strat. Không làm Core hay Lab chỉ để cho đủ.
2. Core giữ đủ dữ kiện về game của bản trước (chủ dự án quyết định ngày 27/12/2026). Dữ kiện mới thì chỉ thêm khi Lab cần để trả lời một câu hỏi cụ thể. Dữ kiện không làm đổi lời khuyên thì không hiện ra màn hình.
3. Kỳ vọng viết trước, mã viết sau. Điểm bộ đề chỉ được tăng; kiểm thử chặn việc tụt lại.
4. Luật cũ chỉ bị thay khi Lab trả lời cùng bộ đề đó tốt ít nhất bằng.
5. Lab không chắc thì nói ít đi, không đoán.
6. Không thêm cổng duyệt, sổ trạng thái hay bản kế hoạch thứ hai.
7. Không yêu cầu kiểm chứng trong game (chủ dự án quyết định ngày 31/12/2026). Nguồn mâu thuẫn thì lấy thông báo mới nhất của Riot, rồi tới ảnh của chủ dự án; phần còn lại ghi là giả định ở Core và làm tiếp.

## Tạm không làm

Mô phỏng từng mili giây, bảng sát thương cho người chơi xem, liệt kê mọi tổ hợp trang bị, tính năng mới cho bản dùng với AI. Bản AI vẫn được dựng và kiểm thử ở mỗi chặng.

## Rủi ro đã biết

- **Đáp án của bộ đề do Claude viết** từ dữ kiện chiêu, chưa có người chơi thật xem lại. Đề sai thì suite sẽ học sai.
- **Con số của Lab là ước lượng.** Lab chỉ được tin ở mức so sánh, không phải con số tuyệt đối.
- **Bộ trang bị gốc và danh sách mua thêm của Yi** dựa trên lối chơi phổ biến, chưa đối chiếu hết với tỉ lệ thắng thật.
- **Core lỗi thời sau mỗi bản cập nhật của Riot** nếu chưa dán patch notes vào app.

**Bard đã làm đổi những gì cho cả suite:**

- Core có thêm bốn từ. `backstop`: khống chế chỉ có khi trúng tiếp tường hoặc người đứng phía sau (chiêu 1 của Bard). `slam`: choáng khi bị đẩy trúng tường (Vayne, Poppy). `both`: trúng cả đồng đội lẫn địch. `ripen`: đặt sẵn, đủ số giây mới có tác dụng cao nhất.
- Ngưng đọng không còn được coi là lúc dồn sát thương, vì không ai trong vùng nhận sát thương. App từng khuyên nối chiêu vào người đang ngưng đọng và ghép Bard với Ornn để "ngưng đọng thêm". Nay mọi câu đều nói dồn chiêu khi hết ngưng đọng, kể cả khi Bard là đồng đội.
- Chiêu cuối làm ngưng đọng cả nhóm có một việc mỗi trận (`freezeOf`): ngắt chiêu đứng vận, chặn những người cùng áp sát, hoặc giữ hai người mỏng cho đội kịp tới. Chiêu 1 nối ngay khi ngưng đọng vừa tan, lúc hai người đứng thẳng hàng.
- Khống chế cần tường hoặc người đứng sau (`pinchPlan`): nói nhắm ai, canh lúc thẳng hàng với ai, chờ chiêu thoát hay chiêu chặn nào. Ở phía bị bắn, app không còn bảo đứng sau lính để né chiêu 1 của Bard, vì như vậy là tự rơi vào thế bị choáng. Gặp Vayne hoặc Poppy thì dặn tránh tường.
- Hỗ trợ có chiêu mở lối tắt được chỉ lúc nào sang đường giữa và vì ai (`roamPlan`), và cả đội rút bằng lối đó khi kém người.
- Tướng hỗ trợ bảo vệ có câu riêng khi đang mạnh, đang yếu và trước một tướng địch đang mạnh (`carePlan`). Trước đây chỉ Yuumi và tướng áp sát có.
- Ở phần đi đường, cặp chiêu cần chiêu cuối nay ghi "Từ cấp 5".

Một đề chung được sửa: gặp Syndra mạnh, món kế tiếp của hỗ trợ hồi máu không bắt buộc có kháng phép. Món gỡ khống chế cho đồng đội cũng đúng, vì người Syndra nhắm tới là xạ thủ.

**Blitzcrank đã làm đổi những gì cho cả suite:**

- Lab có khái niệm chiêu móc (`hookOf`): ai có, tự bay tới hay kéo địch về, khống chế tầm gần nào chỉ với tới sau khi đã kéo. Trước đây app bảo Blitzcrank dùng chiêu 2 áp sát rồi hất tung, bỏ qua chiêu 1. Nay thứ tự luôn là chiêu 1 rồi chiêu 3. Thứ tự này cũng dùng cho Pyke ở câu gank và câu phối hợp.
- Ở đường (`hookPlan`): kéo ai trước, chờ chiêu thoát, khiên phép hay tường chắn đạn nào. Gặp Leona, Alistar, Rell, Rakan hoặc Pyke thì chiêu 3 để dành cho lúc họ lao vào xạ thủ, nên không câu nào còn bảo nối chiêu 3 sau khi kéo.
- Không kéo nhầm người (`lureOf`): tướng đỡ đòn có khống chế cứng quanh mình, như Malphite, Amumu, Galio, Kennen, chỉ chờ được đưa vào giữa đội ta.
- Trong giao tranh mỗi chiêu một việc. Chiêu 3 giữ cho người áp sát nguy hiểm nhất. Chiêu cuối câm lặng người thứ hai, ngắt chiêu đứng vận ở gần, hoặc giữ chân người còn chiêu thoát vừa bị kéo. Chiêu 1 ngắt chiêu đứng vận ở xa như chiêu cuối của Miss Fortune.
- Hỗ trợ có chiêu móc dài được tính là người mở giao tranh khi trong đội không ai mở tốt hơn.
- Core có từ mới `tire`: tăng tốc xong thì chính mình bị làm chậm (chiêu 2 của Blitzcrank). Chiêu như vậy không còn được khuyên dùng để áp sát, và khi rút thì chỉ dùng nếu một lượt chạy đủ về tới trụ.

Một đề riêng được sửa: đề 20 ban đầu đòi phần giao tranh nhắc khiên phép của Nocturne. Khiên đó chỉ che chính Nocturne, người không nên kéo, nên đề đổi sang Sivir. Chiêu phải chờ đã nói ở phần đi đường thì giao tranh không giải thích lại.

**Brand đã làm đổi những gì cho cả suite:**

- Khống chế phải mồi trước nay có tên riêng trong Core (`primed`, chiêu mồi là `prime`): chiêu 1 của Brand, chiêu 2 của Ryze, chiêu 3 của Syndra. Trước đây cả 180 trận thử đều bảo Brand làm choáng bằng chiêu 1 mà không nhắc phải châm lửa. Nay mọi câu đều nói đủ thứ tự, "chiêu 3 rồi chiêu 1". Dặn giữ lại thì giữ cả hai chiêu.
- Chiêu nổ trễ chỉ được khuyên nối sau khi khống chế đã trúng. Từ cấp 5, trúng khống chế thì nói luôn cách dồn chiêu cuối vào đối thủ không có chiêu thoát.
- Chiêu cuối nảy giữa những người đứng gần nhau (`bounce`) có một việc mỗi trận: dùng khi hai người cùng áp sát, khi đồng đội khống chế cả nhóm, hoặc lên mục tiêu có người đứng cạnh.
- Sát thương theo máu tối đa (`melts`): đội địch toàn tướng đỡ đòn thì nói vì sao vẫn nên dồn chiêu vào người đứng gần nhất.
- Tướng dồn chiêu từ xa biết giữ khống chế để ngắt chiêu cuối phải đứng vận, như của Katarina, Samira, Miss Fortune, Fiddlesticks, Vel'Koz.
- Khống chế đã dùng lên mục tiêu hoặc giữ để ngắt thì phần rủi ro không còn bảo giữ chính chiêu đó để tự vệ. Lỗi này có từ trước, Lux gặp ở 14 trong 80 trận.
- Hỗ trợ đánh xa (`shieldLane`): khống chế dành cho người sẽ lao vào xạ thủ hoặc kéo xạ thủ đi. Không có ai như vậy thì nói chiêu nào lan sang cả hai người ở đường Rồng.
- Tường chắn đạn: nêu đủ các chiêu của mình bị chặn, không chỉ khống chế chính.
- Tỉ lệ trúng của khống chế phải mồi (`PRIMED` trong `lab/fight.js`) đặt ở 0,5, vì cần hai chiêu trúng liên tiếp. Mức 0,7 làm trận có Syndra đổi trang bị của tướng khác và trượt một câu trong bộ đề trang bị. Điểm đo khắc chế gần như không đổi (0,7039 so với 0,7050). Trọng số khắc chế khớp lại cũng không khá hơn ở nhóm để riêng nên giữ trọng số cũ.

Ba đề riêng được sửa. Đề 3 nhận thêm câu "chiêu 1 trúng thì dùng chiêu 2", vì lúc đó mục tiêu đang choáng. Đề 11 nhận thêm cách để đồng đội có khống chế chắc trúng ra tay trước. Đề 24 tách phần của Olaf thành đề 29: chỉ cấm bảo làm choáng Olaf mà không nhắc chiêu cuối của Olaf.

**Braum đã làm đổi những gì cho cả suite:**

- Khống chế phải tích đủ đòn có từ riêng trong Core (`tally`, `rest`): chiêu 1 hoặc đòn đánh của Braum đặt đòn đầu, đồng đội đánh tiếp cho đủ bốn. Đi đường nay nói đặt lên ai, chờ chiêu nào của địch, cùng ai đánh thêm ba đòn. Cuối trận nói choáng xong thì chuyển sang ai, vì người vừa bị choáng chưa tích tiếp được. Người gặp Braum được dặn lùi lại ngay khi trúng chiêu 1.
- Khiên và tường chắn đạn của mình (`parryOf`) có đúng một việc ở đường và một việc trong giao tranh: chiêu kéo, rồi khống chế, rồi chiêu gây nhiều sát thương. Trong giao tranh thì loạt đạn của chiêu cuối đứng trước. Trước đây chiêu 3 của Braum bị hứa cho hai chiêu cùng lúc.
- Chiêu chỉ nhảy về đồng đội (`leapOf`) dành cho người áp sát mà khống chế chính không giữ. App không còn bảo dùng chiêu đó để né, để thoát hay để áp sát; lỗi này từng có ở 148 trong 200 trận có Braum.
- Chiêu cuối khống chế bay xa thì đứng nguyên chỗ mà bắn để mở giao tranh: không bảo tiến tới, không bảo chờ đồng đội theo kịp.
- Chiêu chỉ hất tung lâu người đầu tiên (`tail`) không còn được gọi là khống chế cả nhóm. Đồng đội vẫn nối chiêu cuối được, nhờ vùng làm chậm mạnh.
- Đồng đội cần địch bị hất tung để dùng chiêu cuối, như Yasuo, được nhắc nối ngay.
- Người đánh gần không có chiêu đưa tới địch, trong một đội cấu rỉa từ xa, được dặn đứng chắn phía trước thay vì "chờ mục tiêu thấp máu rồi áp sát".
- Hỗ trợ đỡ đòn lúc đang mạnh: khống chế đã giữ cho người áp sát thì không còn bảo để dành cho người đứng sau tuyến trước.
- Thẻ từng tướng địch nói cùng một việc với phần giao tranh cho cả ba chiêu.

Ba đề được sửa. Đề 15 thêm điều kiện dùng chiêu cuối từ xa. Đề 25 nhận cả câu nêu đích danh người kế tiếp. Đề 44 không còn tính nhầm chiêu của Ashe và Orianna là của mình. Đề 12 viết sau khi đã đọc chữ của app, các đề khác viết trước.

**Caitlyn đã làm đổi những gì cho cả suite:**

- Bẫy đặt dưới đất (`trapOf`) không còn được gọi như một chiêu khống chế bắn ra. Đồng đội khống chế trước rồi bẫy mới nối theo, kể cả khi người đi rừng tới gank. Bẫy có nhiều lượt được đặt sẵn ở bụi sông khi chưa rõ rừng địch ở đâu, hoặc ngay dưới chân khi hai người cùng áp sát được.
- Chiêu làm chậm rồi đưa mình lùi lại được giữ cho đúng chiêu địch dùng để lao tới, kể cả xạ thủ nhảy vào như Tristana. Hai người cùng lao tới được thì gộp thành một câu. Chiêu chỉ lùi lại của địch không còn bị coi là chiêu áp sát; lỗi này từng có giữa Aurora và Caitlyn.
- Chiêu thoát duy nhất không còn bị đem né một chiêu chỉ làm chậm hay câm lặng. Gặp chiêu kéo thì câu dặn là đứng sau lính, chiêu thoát để dành cho lúc hết lính chắn.
- Xạ thủ đánh xa hơn hẳn xạ thủ địch (`outreaches`, chênh từ 125) được nhắc dùng lợi thế đó thay cho câu chung về tốc độ dọn lính. Địch có chiêu tăng tầm đánh thì không tính.
- Chiêu cuối phải đứng yên để ngắm chỉ được dặn dùng khi người áp sát ở xa. Chiều ngược lại, người đang thấp máu gặp Caitlyn hay Akshan được dặn đứng sau tướng đỡ đòn.
- Core có thêm hai từ `farhit` và `netted`: mục tiêu vừa trúng bẫy hoặc lưới thì đòn cường hóa bắn được từ xa gấp đôi. Câu giữ chiêu lùi và câu phối hợp lúc giao tranh có nói điều này.
- Đường Rồng chỉ còn một chỗ trống thì câu nối chiêu với đồng đội đứng trước câu về tốc độ dọn lính. Hỗ trợ chỉ khống chế chắc bằng chiêu cuối nhưng có chiêu móc, như Nautilus, thì nối theo chiêu móc ngay từ đầu trận.
- Hai câu về Baron từng đọc y hệt nhau ở phần lớn số trận nay nêu tên người đi rừng địch: cắm mắt để biết người đó tới lúc nào, và người đó vắng mặt thì lấy Baron an toàn hơn.
- Một câu về lối đánh bị cắt cụt ("Phía sau khi địch đang lấy Rồng.") khi đội không có ai áp sát được, nay đã trọn câu.

Bốn đề được sửa. Đề 1 xếp nhầm Draven rồi Kog'Maw vào nhóm đánh gần hơn hẳn, nay dùng Sivir. Đề 9 cấm cả chiêu cuối của Sona, trong khi chiêu đó làm choáng thật. Đề 10 chấm nhầm chiêu của người khác. Đề 29 có cả Akshan ở đường giữa, nơi không gặp Caitlyn, nay thay bằng một cặp đường Rồng có Leona. Hàm chấm chung trước đây tính "bạn đặt bẫy" là việc của đồng đội. Hai câu viết sẵn cũng được sửa: cặp Caitlyn và Jinx, và lý do chọn trước Zeri (tầm đánh của Zeri xa hơn Caitlyn).

**Camille đã làm đổi những gì cho cả suite:**

- Chiêu cuối chọn một tướng rồi nhốt lại (`cageOf`) chỉ còn một việc: bắt mục tiêu. App nói nhốt ai, ngay sau khống chế nào, và vì sao không phải đợi người đó dùng hết chiêu thoát. Trước đây app vừa bảo đợi mục tiêu lướt, vừa bảo để dành chiêu này để né cả chiêu nhỏ. Nay chỉ khi địch mở giao tranh bằng chiêu cuối như Malphite, app mới nhắc né, và gộp vào cùng một câu: nhảy vào nhốt mục tiêu đúng lúc đó.
- Người đẩy lẻ có chiêu nhốt thì được giao việc tới giao tranh để bắt người. Chỉ khi thắng được đường của mình, như khi gặp Kayle hay Sion, app mới giao việc đẩy lẻ. Trước đây trận nào app cũng bảo đẩy lẻ. Người đẩy lẻ khác không đổi.
- Hai đòn cường hóa mà đòn sau phải chờ một nhịp (`paced`) có câu riêng cho từng loại đối thủ: chờ địch dùng chiêu gây mù hoặc né đòn, nhấn vào sát thương chuẩn trước người nhiều giáp, hoặc đánh xong thì lùi.
- Chiêu chỉ mạnh ở nửa ngoài (`outer`) không còn được dặn nối ngay sau khi áp sát. Trước địch đánh xa, app nhắc canh cho địch nằm ở nửa ngoài.
- Chiêu phải móc vào địa hình thì câu giao tranh nói luôn là móc vào tường gần mục tiêu.
- Đường hai người luôn có ít nhất một câu nói dùng chiêu nào của mình lên ai, kể cả khi câu đầu chỉ dặn né.
- Core có thêm hai từ `paced` và `scatter` (đẩy mọi địch khác ra khỏi chỗ mục tiêu).

**Cho'Gath đã làm đổi những gì cho cả suite:**

- Câm lặng cả nhóm ngay trước mặt (`muteOf`) được dùng trước chiêu khống chế: địch không lướt hay né được chiêu theo sau, nên app không còn bảo đợi địch dùng hết chiêu thoát. Địch có lá chắn chặn khống chế như Morgana thì vẫn phải đợi lá chắn đó.
- Khống chế trúng người sống nhờ chiêu thì nối câm lặng ngay để họ không kịp trả đòn.
- Chiêu cuối chỉ để kết liễu (`reapOf`) được nói rõ dành cho ai: trong giao tranh là người đứng gần nhất hoặc mục tiêu mỏng, khi đi đường là đối thủ. Địch có người giữ mạng cho đồng đội thì đợi chiêu đó trước, trừ người chỉ cứu được đồng đội như Shen.
- Người đánh xa gặp tướng có chiêu cuối kết liễu không né được (Garen, Veigar, Cho'Gath) được nhắc không đứng gần khi thấp máu.
- Người đánh gần còn khống chế thứ hai, hay câm lặng, được nhắc giữ lại để ngắt chiêu cuối mà địch phải đứng vận, trừ khi đó là chiêu gây sát thương chính như chiêu 1 của Aatrox. Trước đây chỉ hỗ trợ và người dồn chiêu từ xa mới có câu này. Chiêu đã giữ như vậy thì phần đối phó tướng địch đang mạnh và các thẻ không bảo dùng lên người khác nữa.
- Đồng đội chỉ dùng được chiêu cuối khi địch đang bị hất tung (Yasuo) được nhắc ngay trong phần giao tranh của người đánh gần.
- Chiêu cuối mạnh hơn hẳn lên quái (`beast`, từ mới trong Core) được nhắc dùng để kết liễu Rồng, Sứ Giả và Baron.
- Người đỡ đòn ở cuối trận có câu riêng theo trận: đứng trước ai, ai áp sát thì quay về. Câu cắm mắt phía Baron và câu giữ Dịch Chuyển nêu tên người đi rừng thay cho câu giống nhau ở mọi trận.
- Đang mạnh thì không còn bị bảo chờ đủ trang bị, kể cả khi cả hai đội đều mạnh về cuối trận.

Năm chỗ của đề được sửa, chỉ ở bộ dò. Đề 6 tính nhầm chiêu 2 của mình là chiêu của Poppy. Đề 7 nhận thêm cách đặt chiêu 1 khi địch chạy tới, đúng với chiêu nổ trễ. Đề 31, và đề 28 của Camille, đặt nhầm tướng vào đội nhà. Hàm chấm chung bỏ sót phần việc của bạn trong câu "để đồng đội dùng chiêu trước rồi mới dùng chiêu của mình".

**Corki đã làm đổi những gì cho cả suite:**

- Người đánh xa không lấy chiêu phải đứng lại xả liên tục làm chiêu chính khi còn chiêu bắn được từ xa. Chiêu xả đó chỉ được nhắc thêm khi đứng lại đánh tiếp được, không nhắc trước đối thủ mạnh hơn ở đầu trận.
- Người đánh xa chỉ được dặn lướt vào khi chiêu lướt được hồi lại lúc hạ gục (Akshan). Chiêu lướt duy nhất của Corki chỉ để né và thoát.
- Người đứng xa đã giữ chiêu lướt để thoát người áp sát thì không còn bị bảo dùng chính chiêu đó để né chiêu của tướng khác (`exitFor`). Trước khi sửa, 47 trong 125 trường hợp của Corki và 34 trong 150 trường hợp của Caitlyn bị lỗi này.
- Chiêu cuối tích được nhiều lượt bắn (`volleys`) được dặn bắn dần trước giao tranh: nhắm ai, ai dễ chắn nhất, chờ chiêu phản đạn nào.
- Chiêu giảm giáp, kháng phép của người đánh xa (`soften`) được dặn dùng lên người đứng gần nhất khi địch nhiều tướng đỡ đòn.
- Đồng đội cùng đường giữ chân địch trước thì app nói rõ nối bằng chiêu nào (`followOf`) thay cho câu chung "dồn sát thương ngay sau đó". Bẫy, nội tại, chiêu thoát, chiêu đẩy địch ra xa và chiêu cần cộng dồn không được tính.

Ba chỗ của đề được sửa, chỉ ở bộ dò. Đề 6 bảo né W của Alistar, chiêu này chọn thẳng mục tiêu nên không lướt né được. Đề 10 bảo đứng lại xả chiêu 3 trước Leona, cặp mạnh hơn ở đầu trận. Đề 27 bắt buộc nhắc Corki trong khi nhắm Ahri cũng đúng. Ba đề của Cho'Gath có tướng đứng ở cả hai đội cũng được sửa.

**Darius đã làm đổi những gì cho cả suite:**

- Người đánh gần có chiêu kéo mọi địch ngay trước mặt (`tugOf`) thì chiêu đó là chiêu mở đầu khi không có khống chế nào chắc hơn: lúc nào kéo, nối chiêu nào, chiêu nào của địch chặn được, kéo ai khi đi gank.
- Nội tại đặt cộng dồn chảy máu (`bleedOf`): nói rõ khi nào đánh dài mới đáng, vì đòn đánh trượt thì không đặt được cộng dồn. Tướng khác gặp Darius được dặn lùi trước khi bị đặt đủ năm cộng dồn.
- Chiêu chỉ mạnh ở nửa ngoài nêu đúng thứ mất đi khi trúng nửa trong: làm chậm với Camille, cộng dồn chảy máu với Darius.
- Chiêu cuối hạ gục xong dùng lại được cũng là chiêu để kết liễu, dù có kèm lướt. App nói đủ cộng dồn mới dùng, dành cho ai, chuyển tiếp sang ai, chờ ai dùng chiêu cứu mạng trước.
- Khống chế duy nhất đã giữ để ngắt một chiêu cuối thì không câu nào bảo dùng nó để bắt người, kể cả lúc đang mạnh. Khống chế đã dành cho tướng đang mạnh thì câu giao tranh không dặn giữ cho người khác.
- Câu dạy riêng cho một cặp tướng chưa nói tới chiêu mở đầu hoặc cách trao đổi thì app thêm câu tính từ chiêu, vẫn không quá ba câu.

Hai câu dạy riêng cho Garen và Nasus được viết lại để không lẫn chiêu của họ với chiêu của Darius. Không đề nào phải sửa.

**Diana đã làm đổi những gì cho cả suite:**

- Chiêu lướt hồi lại ngay khi mục tiêu đang mang dấu (`spurOf`): mọi câu bảo lao vào đều nói chiêu đặt dấu trước, ở đường, khi gank, trong giao tranh và lúc đang mạnh. Tường chắn đạn, chiêu né và chiêu cấm lướt được tính lên đúng chiêu bị hỏng.
- Đi gank không cần khống chế cứng mới có câu riêng: có chiêu đặt dấu rồi lướt tới cũng nói rõ nhắm ai, chờ chiêu gì, ai khống chế trước.
- Tướng khác gặp người có bộ chiêu này được dặn né đúng chiêu đặt dấu.
- Chiêu cuối chỉ nổ quanh mình (`novaOf`) có một việc trong mỗi trận: nối ngay sau đồng đội khống chế cả nhóm, không có ai như vậy thì chờ hai địch đứng gần. Câu phối hợp không giao thêm việc khác cho chiêu này.

Một đề được sửa cho đúng bộ chiêu: chiêu cuối của Diana cũng đặt dấu, nên câu lao vào sau khi chiêu cuối trúng không phải nhắc chiêu 1.

**Dr. Mundo đã làm đổi những gì cho cả suite:**

- Người đánh gần không có khống chế cứng nhưng ném được chiêu làm chậm từ xa (`dragOf`): có câu gank và câu vào giao tranh riêng bằng chính chiêu đó. Khiên chặn khống chế không cản được chiêu làm chậm, chỉ tường chắn đạn mới cản.
- Chiêu ném hồi trong sáu giây trở lại (`lob`): cấu rỉa cả buổi đi đường, không dặn chờ đối thủ hết chiêu lướt, chỉ dặn tránh lính chắn.
- Chiêu hồi lại sát thương vừa chịu (`braceOf`) được dặn bật khi đối thủ áp sát. Nội tại chặn khống chế đầu tiên (`soak`) được nêu cùng đúng chiêu mà nó chặn.
- Chiêu cuối hồi theo phần máu đã mất (`surgeOf`): dùng khi còn khoảng nửa máu, sớm hơn khi địch có chiêu cuối kết liễu. Người đánh theo máu tối đa ở tuyến sau được nêu tên.
- Câu tranh Rồng khi đường Baron yếu hơn nay nêu tên tướng địch mạnh hơn ở đường đó.

Một đề được sửa cho đúng: đề đầu tiên đòi Orianna đặt quả cầu lên Dr. Mundo, nhưng tướng này không lướt vào được nên để Vi mở giao tranh.

**Draven đã làm đổi những gì cho cả suite:**

- Đòn cường hóa để rơi rìu phải bắt lại (`juggleOf`): đi đường nói bỏ rìu khi địch còn chiêu khống chế hay bẫy nhắm được vào chỗ rơi, giao tranh nói bắt ở phía nào. Ở đội kia, người có chiêu bay thẳng được dặn nhắm vào chỗ rìu rơi, người đánh gần được dặn áp sát lúc đối thủ đi bắt rìu.
- Chiêu cuối chỉ gây sát thương nhưng bay khắp bản đồ (`lanceOf`): nối sau đồng đội khống chế cả nhóm, không có thì kết liễu mục tiêu mỏng. Từ cấp 5 còn giúp được đường khác khi rừng nhà gank ở đó.
- Chiêu đẩy lùi của xạ thủ cũng ngắt được chiêu cuối phải vận (`brakeOf`, `stallPlan`).
- Chiêu vừa tăng tốc độ đánh vừa tăng tốc chạy được dặn bật đúng lúc hỗ trợ giữ chân được địch (`rallyPlan`).
- Chiêu đẩy lùi duy nhất đã giữ cho người áp sát thì câu đi bắt người lúc đang mạnh và câu đối phó tướng khác không bảo dùng chiêu đó nữa (`peelFor`).

Một đề được sửa: đề 29 lúc đầu hỏi Morgana và Leona, hai tướng chưa làm trọn, nên thay bằng Ashe, Blitzcrank và Brand.

**Ekko đã làm đổi những gì cho cả suite:**

- Vùng khống chế phải đặt trước vài giây rồi tự bước vào (`zoneOf`, từ `stepin` trong Core): mọi câu đều nói đặt vùng trước, không câu nào bảo giữ chiêu đó để ngắt, để chặn người áp sát hay để chạy trốn. Khi gank, vùng đặt sau lưng mục tiêu và đồng đội giữ người đó lại trong lúc chờ. Đồng đội của Ekko cũng được dặn theo thứ tự ấy, trước đây câu gọi gank bảo Ekko làm choáng nối tiếp.
- Gặp vùng đó ở đội địch thì rời khỏi vùng ngay khi nó hiện ra, vì Ekko phải bước vào mới làm choáng được. Trước đây lời khuyên là đứng ngoài tầm 1.600.
- Chiêu cuối đưa mình về chỗ cũ (`rewindOf`, từ `rewind` trong Core) là đường rút sau khi dồn chiêu: dùng trước chiêu kết liễu hoặc trước khống chế nặng nhất chưa nhắc tới, không có thì quay về cạnh người đỡ đòn. Chiêu này không còn bị tốn để né một chiêu hay nối theo đồng đội. Ở đội địch, đối thủ cùng đường và người đang nhắm Ekko được dặn để lại một chiêu tới khi Ekko đã dùng nó.
- Nội tại đủ ba đòn tính cả lượt chiêu tự bay về (`trioOf`).

Một đề được sửa: đề 34 lúc đầu hỏi Darius ở trận có Kai'Sa là mục tiêu, tức không phải hạ Ekko. Nay đội địch là bốn tướng đỡ đòn cùng Ekko.

**Evelynn đã làm đổi những gì cho cả suite:**

- Khống chế đánh dấu trước rồi chờ vài giây mới đánh (`hex` trong `zoneOf`, từ `brew` trong Core) luôn đi đầu: gank, giao tranh và lúc đi bắt người đều nói dùng lên ai, chờ bao lâu, rồi lao tới bằng gì. Trước đây app bảo áp sát rồi mới mê hoặc, tức là dấu chưa kịp có tác dụng. Chiêu này không còn bị giữ để ngắt, để cản người áp sát hay để chạy trốn. Người đi đường có Evelynn ở rừng nhà được dặn giữ mục tiêu lại trong lúc chờ.
- Gặp dấu đó ở đội địch thì lùi về phía đồng đội ngay. Câu về Mắt Kiểm Soát cũng nhắc thêm điều này. Không câu nào còn bảo chờ địch dùng chiêu đó rồi mới vận chiêu, vì lúc ấy mới là lúc sắp bị ngắt.
- Chiêu cuối mạnh hơn gấp đôi lên người ít máu rồi đưa mình ra xa (`away` trong `reapOf`) chỉ có một việc là kết liễu, trừ khi đang rút vì kém người. Người sắp bị kết liễu cũng được tính tới chiêu này.
- Nội tại tàng hình (`lurkOf`): hạ xong một người thì rời giao tranh vài giây để tàng hình lại. Tướng đi rừng khác được nói rõ trước cấp 5 người này chưa tàng hình được.
- Đội có lối chơi bắt lẻ thì câu về cách thắng và câu về Rồng nói rõ bắt ai, trước đây giống nhau ở mọi trận. Áp dụng cho cả 144 tướng.
- Phần giao tranh đã bảo để Galio mở giao tranh thì không câu nào nói ngược lại là bạn áp sát trước cho Galio bay theo.

Ba đề được sửa. Đề 18 lúc đầu hỏi cả Malzahar, tướng chưa có trong Tốc Chiến. Đề 25 và 26 lúc đầu để Ahri ở cả hai đội, nay người đi đường giữa của địch là Veigar.

**Ezreal đã làm đổi những gì cho cả suite:**

- Chiêu dính lên mục tiêu rồi phải đánh trúng thêm một lần mới nổ (`latchOf`, từ `latch` trong Core) luôn đi trước chiêu chính: đi đường, nối theo đồng đội, giao tranh và lúc đang mạnh đều nói "chiêu 2 rồi chiêu 1". Trước đây app chỉ nói chiêu 1, hoặc đặt chiêu 1 trước. Gặp chiêu đó ở đội địch thì lùi ra sau lính.
- Chiêu chính bay thẳng, bị lính chắn và hồi nhanh thì bắn mỗi khi không có lính chắn giữa, không phải chờ đối thủ hết chiêu lướt. Chỉ chiêu dính mới để dành cho lúc đó (`openShot`).
- Chiêu cuối bay khắp bản đồ mà chưa có đường nào đáng giúp thì để dành kết liễu đối thủ chạy về trụ (`lanceOn`). Đã có việc đó thì phần đi đường không bảo nối chiêu này theo hỗ trợ nữa.
- Hỗ trợ có khống chế thường thì câu phối hợp ở đường nói cách nối từ cấp 1, không chỉ nói chiêu cuối từ cấp 5.
- Đã có câu dạy riêng cho một đối thủ thì chiêu kéo của người còn lại (Blitzcrank, Thresh, Nautilus) vẫn được nhắc: đứng sau lính.

Một đề được sửa: đề 28 lúc đầu để Lulu ở cả hai đội, nay hỗ trợ địch là Nami.

**Fiddlesticks đã làm đổi những gì cho cả suite:**

- Chiêu dùng lúc địch chưa nhìn thấy mình thì làm hoảng sợ (`duskOf`, từ `unseen` trong Core). Gank thì mở bằng chiêu 3 từ bụi cỏ, từ cấp 5 thì vận chiêu cuối ở chỗ khuất rồi dịch chuyển vào, và app nói rõ ai trong đường đó sẽ hoảng sợ. Trước đây app coi chiêu cuối của Fiddlesticks là chiêu gây sát thương phải đứng vận, dễ bị ngắt.
- Trong giao tranh, chiêu cuối đó có đúng một việc (`duskJob`): vào cùng lúc đồng đội mở giao tranh, tự mở khi đội không có ai mở được, hoặc nấp cạnh người mà nhiều tướng địch sẽ lao vào rồi phản công. Địch có chiêu soi được bụi cỏ thì dặn đổi chỗ nấp.
- Chiêu cuối đã vận xong từ chỗ khuất thì không ngắt được nữa (`stalls`). Các tướng khác gặp Fiddlesticks không còn được dặn giữ khống chế để ngắt, mà được dặn cắm mắt các bụi cỏ quanh đội.
- Phần lớn đội địch ngắt được chiêu chính (`cutters`) thì app chỉ cho duy trì chiêu đó ngay sau khi cả nhóm hoảng sợ, thay vì bảo chờ từng người. Áp dụng cho mọi tướng phải đứng vận chiêu chính.
- Tướng phải đứng vận chiêu chính dành khống chế còn rảnh để ngắt chiêu cuối của địch (`idleOf`), và không bị dặn giữ chính chiêu đang dùng để giữ mục tiêu lại.
- Đối thủ né được mọi chiêu (chiêu 1 của Master Yi, chiêu 2 của Maokai) thì chờ dùng xong rồi mới đứng vận. Aurelion Sol cũng được dặn như vậy.
- Lối chơi: Fiddlesticks nay được tính là tướng mở giao tranh được khi chọn tướng và khi đọc đội hình, không còn được khen là bảo vệ đồng đội.

Ba đề được sửa, một đề bỏ. Đề 7 lúc đầu hỏi cả một người đi đường giữa không ở đường đang gank, nay là Xin Zhao đi rừng. Đề 26 lúc đầu tính cả chiêu cuối là chiêu bị ngắt, và có một trận để Ahri ở cả hai đội; nay chỉ tính chiêu 2. Đề 28 nhận thêm mốc "phút 3" là đầu trận. Đề 21 (giữ sát thương chờ chiêu cuối của Zilean, Kayle) bỏ vì Fiddlesticks gây sát thương cả nhóm, không kết liễu một người.

Năm đề của tướng khác cũng được sửa (Alistar 20, Bard 15, Blitzcrank 21, Brand 23, Braum 21): các đề này dạy giữ khống chế để ngắt chiêu cuối của Fiddlesticks, điều nay biết là không làm được. Chúng hỏi Nunu & Willump thay vào.
