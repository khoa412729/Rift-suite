# Rift Suite: bốn trang, dựng trên khung app cũ

Ngày 25/12/2026. Thay phần "Màn hình", "Bỏ hẳn so với app cũ" và giới hạn số chữ trong [bản 24/12](2026-12-24-rift-suite-design.md). Mục đích, nguồn dữ liệu và cách viết câu trong bản đó vẫn giữ.

## Vì sao làm lại

Chủ dự án dùng thử bản một màn và thấy dở hơn app cũ. Ý của chủ dự án:

- Lấy kiến trúc app cũ làm nền.
- App cũ có hai chỗ yếu lớn: gợi ý chưa tốt cho mọi tình huống cấm chọn và đội hình, và không có cách cập nhật theo patch notes. Phần còn lại của cấu trúc vẫn đáp ứng.
- Giao diện xấu.

Nên bản này: giữ đủ các trang và tính năng của app cũ, làm mới phần gợi ý, thêm phần tự cập nhật, vẽ lại toàn bộ giao diện. Bản một màn góp lại phần dữ liệu đã rà, câu chữ gọn và cách tính điểm có lý do đi kèm.

## Bốn trang

**Các bước.** Chủ dự án xác nhận trình tự của app cũ là đúng, lỗi chỉ ở chỗ dồn hết vào một trang dài. Vì vậy mỗi trang được chia theo quá trình, mỗi bước gọn trong một màn điện thoại 390×844: Thiết lập, Cấm, Chọn; Trang bị, Ngọc và chiêu, Tình huống; Tổng quan, Giai đoạn, Thế trận, Đối thủ, Đường. Riêng danh sách gợi ý chọn được phép kéo, nhưng phải thấy ngay ít nhất hai gợi ý.

**Phần cấm.** Như app cũ: chọn đội cấm, nhập tướng, tối đa năm tướng mỗi đội, đủ một đội thì tự chuyển sang đội kia. Bên dưới là năm gợi ý cấm kèm lý do và tỉ lệ cấm; bấm Cấm là ghi ngay. Gợi ý ưu tiên tướng khắc chế tướng dự định hoặc tướng sở trường, sau đó tới tướng mạnh và thường bị cấm.

**Ngôn ngữ.** Toàn bộ chữ trong app dùng văn viết: câu ngắn, trang trọng vừa đủ, mỗi khái niệm một thuật ngữ (đội ta, đội địch, tướng đỡ đòn, chiêu cơ động, cấu rỉa, áp sát, trang bị). `app/tests/wording.test.mjs` chặn các từ văn nói đã gặp.

**Chọn tướng.** Mười lượt theo thứ tự 1-2-2-2-2-1, đội mình chọn trước hay sau, bạn chọn thứ mấy cũng được. Lượt của bạn gợi ý cho bạn; lượt đồng đội gợi ý cho các đường còn trống; lượt địch đoán họ lấy ai và mình đáp bằng ai; lượt đôi có thêm gợi ý theo cặp. Có tướng định chơi, tướng tủ, chế độ nhập tự do, đổi đường, kéo đổi chỗ, lùi từng bước. Đủ ba tướng thì đọc lối đánh của mỗi đội trong tám lối, chỗ thiếu, tỉ lệ sát thương, mạnh lúc nào.

**Trang bị.** Đồ theo trận, bộ gốc, kiểu khác; món khởi đầu; món nên đổi khi gặp đúng tướng địch nào; ngọc, phép, năm cấp đầu. Người dùng sửa được bộ đồ.

**Kế hoạch.** Cách thắng, việc của mình, điều phải tránh, ai gánh, ai mở, ai bảo vệ, năm giai đoạn, đường đi rừng theo phía bùa Đỏ, địch nào đáng dè, đường nào lợi, so sức đầu giữa cuối trận, chơi quanh Rồng, khi thua, ngang, thắng. Chép được để gửi đồng đội.

**Cập nhật.** Một ô dán cho cả patch notes lẫn bảng tỉ lệ thắng, app tự nhận ra. Thêm tướng mới (tính giống một tướng có sẵn), thêm đồ, bỏ đồ, sao lưu ra file.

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
