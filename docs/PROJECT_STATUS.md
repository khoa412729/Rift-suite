# Bảng điều hành — Research batch A/B (30/11/2026)
- Main và repo khác giữ nguyên. M1/M2/M3/M4/M5 đang triển khai.
- R2: hai blocker quyền sử dụng và sao chép vẫn mở; dữ liệu gốc chưa nhập. 18 nguồn có đánh giá sơ bộ, không cấp quyền thu thập hàng loạt.
- Kho nghiên cứu có 91 bản ghi tham chiếu, 44 thay đổi chọn lọc từ Riot 7.3d/7.3f/7.3g, cùng thông số lịch sử 7.3, 6 đối chiếu WRstats cùng upstream Riot, 6 dữ kiện thẻ trang bị và 1 tooltip Sylas cũ. Không xác nhận đầy đủ patch, Ranked hoặc client.
- Tách chuẩn thường (standard_balance, không khẳng định Ranked), AAA ARAM, ARAM, và chế độ chưa biết. So sánh nguồn cùng patch/phạm vi; WRstats archive không là bằng chứng độc lập. Wild Rift Pocket tooltip 7.3f không ghi đè 7.3g.
- Chuẩn 87 trường/12 nhóm; bổ sung dữ liệu theo cấp kỹ năng. Kiểm tra trước: 44/44 PASS tại 7c9985f9d16a40cf8ebe129f78786a8869e4343e, run 46440107660, gói tham chiếu nội bộ artifact 15389232349. Batch A: 52/52 PASS tại 97a1188a0efaa9ab503a8bf1f925811e3cd23bac, run 46442353246. Batch B: chờ kiểm tra commit mới.
- Quy trình nộp thực nghiệm có kiểm tra cấu trúc; 0 quan sát thực tế, chưa phê duyệt độc lập. Bản chuẩn và phát hành BLOCKED.
## Tiếp theo
Kiểm tra CI batch B, mở rộng nghiên cứu các mốc trước đó và dữ liệu riêng từng nguồn; tăng độ phủ công thức, rune, bản đồ và phép bổ trợ; hoàn thiện đánh giá độc lập và hồ sơ quyền theo trường. Không tự nâng cấp bằng chứng hoặc đổi pin ứng dụng.
