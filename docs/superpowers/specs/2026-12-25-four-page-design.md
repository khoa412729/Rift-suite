# Rift Suite: bốn trang, dựng trên khung app cũ

Ngày 25/12/2026. Thay phần "Màn hình", "Bỏ hẳn so với app cũ" và giới hạn số chữ trong [bản 24/12](2026-12-24-rift-suite-design.md). Mục đích, nguồn dữ liệu và cách viết câu trong bản đó vẫn giữ.

## Vì sao làm lại

Chủ dự án dùng thử bản một màn và thấy dở hơn app cũ. Ý của chủ dự án:

- Lấy kiến trúc app cũ làm nền.
- App cũ có hai chỗ yếu lớn: gợi ý chưa tốt cho mọi tình huống cấm chọn và đội hình, và không có cách cập nhật theo patch notes. Phần còn lại của cấu trúc vẫn đáp ứng.
- Giao diện xấu.

Nên bản này: giữ đủ các trang và tính năng của app cũ, làm mới phần gợi ý, thêm phần tự cập nhật, vẽ lại toàn bộ giao diện. Bản một màn góp lại phần dữ liệu đã rà, câu chữ gọn và cách tính điểm có lý do đi kèm.

## Bốn trang

**Các bước.** Chủ dự án xác nhận trình tự của app cũ là đúng, lỗi chỉ ở chỗ dồn hết vào một trang dài. Vì vậy mỗi trang được chia theo quá trình, mỗi bước gọn trong một màn điện thoại: Thiết lập, Cấm, Chọn; Thứ tự mua, Ngọc và chiêu, Tình huống; Giai đoạn, Đối thủ, Hai đội, Thế trận. Riêng danh sách gợi ý chọn được phép kéo, nhưng phải thấy ngay ít nhất hai gợi ý.

**Nhìn như người chơi thật.** Chủ dự án yêu cầu xét xem nội dung đã đủ, rõ và súc tích để chuẩn bị trước trận chưa. Kết quả: đủ nội dung nhưng phải gom từ hai trang, tám bước. Cách sửa:

- Phép và ngọc hiện ngay khi chốt tướng, vì đó là lúc phải đặt trong trò chơi. Đủ mười tướng thì một chạm là tới trang Trước trận: phép và ngọc, đấu đường, giao tranh, đề phòng ai, hướng thắng, tất cả khoảng một trăm chữ.
- Ngọc phòng thủ và phép bổ trợ đổi theo địch, có ghi vì ai. Riot mô tả Ngọn Gió Thứ Hai để chống cấu rỉa và Giáp Cốt để chống dồn sát thương, nên chỉ đổi giữa hai ngọc này theo đối thủ cùng đường. Xạ thủ kém cơ động gặp từ ba tướng khống chế mạnh thì dùng Thanh Tẩy.
- Bỏ những câu trận nào cũng giống nhau: hai dòng "hơn quân số, kém quân số" khi tranh Rồng, câu "sức mạnh hai đội tương đương", dòng "đề phòng nhất" chỉ nêu tên, câu "tỉ lệ thắng cao" khi con số đã nằm ngay bên trên.
- Cỡ màn hình phải thử là phần còn lại sau khi trừ thanh trình duyệt: 393×727, 390×664, 360×616 khi cầm dọc; 802×293, 750×342 khi cầm ngang. Cầm ngang thì đội ta bên trái, đội địch bên phải như trong trò chơi.
- Bộ gõ tiếng Việt đang bật vẫn tìm ra tướng. Nút Quay lại của máy về bước trước. Trình duyệt tải lại trang thì vẫn ở bước đang xem. Chọn tướng không đi vị trí đã thiết lập thì được nhắc.
- Ảnh ghép nhúng thẳng vào chỗ dùng, không đặt trong biến CSS, vì trình duyệt phải chép lại cả megabyte mỗi lần vẽ.

**Phần cấm.** Như app cũ: chọn đội cấm, nhập tướng, tối đa năm tướng mỗi đội, đủ một đội thì tự chuyển sang đội kia. Bên dưới là năm gợi ý cấm kèm lý do và tỉ lệ cấm; bấm Cấm là ghi ngay. Gợi ý ưu tiên tướng khắc chế tướng dự định hoặc tướng sở trường, sau đó tới tướng mạnh và thường bị cấm.

**Ngôn ngữ.** Toàn bộ chữ trong app dùng văn viết: câu ngắn, trang trọng vừa đủ, mỗi khái niệm một thuật ngữ (đội ta, đội địch, tướng đỡ đòn, chiêu cơ động, cấu rỉa, áp sát, trang bị). `app/tests/wording.test.mjs` chặn các từ văn nói đã gặp.

**Đi lại trong app.** Chủ dự án yêu cầu xem lại. Bốn chỗ rối tìm thấy khi đi thử như người chơi, và cách sửa:

- "Trước trận" là thứ cần nhất nhưng nằm trong Kế hoạch, còn "Cập nhật" cả tuần mới dùng một lần lại chiếm một chỗ trên thanh trang. Nay thanh trang đi đúng trình tự một trận: Chọn tướng, Trước trận, Trang bị, Kế hoạch. Dữ liệu mở từ bước Thiết lập; màn rộng đủ chỗ thì vẫn để trên thanh.
- Xem trang bị của một tướng địch xong thì mọi trang đều dính theo tướng đó, không có đường về. Nay chuyển trang là trở lại tướng của mình, và lúc đang xem có nút về. Nút Quay lại của máy thì về đúng tướng vừa xem.
- Trang "Trang bị" có bước đầu cũng tên "Trang bị". Nay là "Thứ tự mua"; không bước nào trùng tên trang.
- Hai bước Thiết lập và Cấm có nút Tiếp tục luôn trong tầm mắt, bước Chọn thì nút nằm khuất bên dưới. Nay cả ba giống nhau.

Trên điện thoại, vuốt ngang ở Trang bị và Kế hoạch để sang bước kế bên; hai mép màn hình chừa cho thao tác quay lại của máy.

**Chọn tướng.** Mười lượt theo thứ tự 1-2-2-2-2-1, đội mình chọn trước hay sau, bạn chọn thứ mấy cũng được. Lượt của bạn gợi ý cho bạn; lượt đồng đội gợi ý cho các đường còn trống; lượt địch đoán họ lấy ai và mình đáp bằng ai; lượt đôi có thêm gợi ý theo cặp. Có tướng định chơi, tướng tủ, chế độ nhập tự do, đổi đường, kéo đổi chỗ, lùi từng bước. Đủ ba tướng thì đọc lối đánh của mỗi đội trong tám lối, chỗ thiếu, tỉ lệ sát thương, mạnh lúc nào.

**Đội hình dị.** Chủ dự án hỏi app có đủ chi tiết cho mọi khả năng không, ví dụ gặp năm đấu sĩ nặng. Tám lối đánh không đủ cho các đội nghiêng hẳn về một phía, nên app xét trước bảy kiểu: bền nhưng ít sát thương, cận chiến kém cơ động, toàn đỡ đòn, nhiều bảo vệ ít sát thương, nhiều sát thủ, đánh xa không có đỡ đòn, và mạnh về cuối trận. Mỗi kiểu có cách đối phó, cách thắng nếu là đội mình và loại tướng nên chọn. Thêm lưu ý khi địch chỉ có một loại sát thương, hồi máu nhiều, tàng hình nhiều hoặc không có khống chế. Cách đối phó xét cả đội mình, nên không có hai câu trái nhau, và không câu nào nhắc tới thứ không có trong trận.

Đặc điểm của tướng được đối chiếu lại với ghi chú từng chiêu của Core ở nhánh lưu trữ. Đó là phần đáng giữ nhất của Core: không đưa số vào app, chỉ dùng để biết đặc điểm nào là đúng.

**Ba lớp trong một app.** Chủ dự án nói rõ vì sao ban đầu có Core và Lab: Core là kiến thức thô gom từ các nguồn, Lab là nơi các kiến thức ấy tương tác với nhau, Strategist là giao diện để chuẩn bị trước trận. Đích đến là một người đồng hành trước trận: lời khuyên riêng cho đội hình, lượt cấm chọn, kèo đấu và kế hoạch trận, như có AI đứng sau nhưng vẫn là một file HTML chạy không cần mạng.

- Core: `app/data/abilities.json` ghi từng chiêu của 144 tướng làm được gì, không có số.
- Lab: `app/src/lab.js` cho chiêu của hai tướng gặp nhau. Từ đó biết chiêu nào ngắt, chặn, né hay giải được chiêu nào; hai đồng đội nối chiêu ra sao; kèo đường của mọi cặp, kể cả khi đi lệch vị trí; và khi nào lựa chọn của mình gặp khó, cần chơi khác đi.
- Strategist: lý do chọn, câu đầu trận, trang Đối thủ, mục "Điều chỉnh" ở Trước trận và trang bị theo thế trận đều lấy kết luận của Lab.

Ba ví dụ của chủ dự án là bài kiểm tra cố định: Rammus chọn đầu rồi gặp ba tướng sát thương phép và một sát thủ; Jarvan IV lúc lợi thế và lúc bất lợi; Master Yi đi đường Baron gặp Vayne. Thêm một bài đo độ riêng: đổi đội hình thì dưới 20% số câu ở Trước trận được phép giữ nguyên. Mỗi chiêu chỉ được dặn dành cho một địch.

**Trang bị.** Đồ theo trận, bộ khi lợi thế, bộ khi bất lợi, bộ gốc, kiểu khác; món khởi đầu; món nên đổi khi gặp đúng tướng địch nào; ngọc, phép, năm cấp đầu. Người dùng sửa được bộ đồ.

**Kế hoạch.** Cách thắng, việc của mình, điều phải tránh, ai gánh, ai mở, ai bảo vệ, năm giai đoạn, đường đi rừng theo phía bùa Đỏ, địch nào cần đề phòng và dùng chiêu nào để đối phó, đường nào lợi, so sức đầu giữa cuối trận, chơi quanh Rồng, khi thua, ngang, thắng. Chép được để gửi đồng đội.

**Dữ liệu.** Một ô dán cho cả patch notes lẫn bảng tỉ lệ thắng, app tự nhận ra. Thêm tướng mới (tính giống một tướng có sẵn), thêm đồ, bỏ đồ, sao lưu ra file.

## Patch notes được tính thế nào

App đọc từng dòng "trước → sau" của mỗi tướng và món, biết hồi chiêu giảm là tốt còn sát thương giảm là xấu, cộng lại thành mạnh lên, yếu đi hoặc không đổi. Người dùng xem lại và sửa trước khi áp dụng. Chỉ bản ra cùng lúc hoặc sau bảng tỉ lệ thắng mới được cộng trừ, vì bản cũ hơn đã nằm trong tỉ lệ thắng rồi. Dữ liệu gốc không bị sửa, bỏ phần cập nhật là trở lại như cũ.

Đã thử với 12 trang thật của Riot (7.2 tới 7.3i, có cả tiếng Việt; bản 7.3e chỉ đổi chế độ phụ nên app báo không có gì để cập nhật) và với chữ chép tay từ trình duyệt. Phần này không đọc được chiêu mới của tướng làm lại; khi đó chỉ biết là có thay đổi.

## Bỏ so với app cũ

| Bỏ | Vì sao |
|---|---|
| Chọn độ sâu tính trước | Người dùng không có cách nào biết nên chọn mức nào; app luôn tính tướng khắc chế địch còn có thể lấy |
| Gói dữ liệu kiểu cũ | Thay bằng ô dán patch notes và file sao lưu |
| Câu rào đón và link dẫn chứng cạnh từng lời khuyên | Dài, không giúp quyết định trong 30 giây |

## Giao diện

Nền than, đội mình xanh, đội địch đỏ, ảnh tướng lớn. Điện thoại: hai hàng năm ô ở trên, thanh bốn trang ở dưới. Máy tính: hai đội ở hai bên, gợi ý ở giữa. Nút cao ít nhất 40 px, không phải kéo ngang ở màn rộng 360 px, không cần mạng, trình duyệt cấm lưu thì vẫn dùng được.

## Giới hạn

- Mỗi dòng tối đa 25 chữ. Bốn dòng cách chơi chính cộng bộ đồ tối đa 140 chữ như trước.
- File app dưới 2,5 MB.
- Các bài kiểm tra chứng minh app chạy đúng và khuyên có lý, không chứng minh app làm tăng tỉ lệ thắng.
