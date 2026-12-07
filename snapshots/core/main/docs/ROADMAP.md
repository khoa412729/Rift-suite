# Lộ trình Rift Core

Mục tiêu: một kho tri thức Wild Rift đa nguồn, có thể truy xuất bằng chứng, quản lý theo phiên bản và dùng chung cho các ứng dụng độc lập.

| Mốc | Kết quả cần đạt | Điều kiện nghiệm thu |
|---|---|---|
| M0 — Khởi động | Phạm vi, vai trò, danh mục nguồn, công việc và tiêu chuẩn báo cáo | Tài liệu tồn tại, đọc lại được, 17 nguồn đã đăng ký; chưa tuyên bố đã thu thập |
| M1 — Bảo toàn nền dữ liệu | Nhập Core R2 nguyên trạng từ Rift Laboratory, chốt phiên bản nguồn, thống kê độ phủ | Hai tệp gốc có SHA-256 trùng bản nguồn; mọi thiếu sót được ghi lại |
| M2 — Chuẩn hóa tri thức | Định danh tướng, kỹ năng, đồ, rune, cơ chế; mô hình bản ghi và bằng chứng | Schema có phiên bản, kiểm tra dữ liệu hợp lệ và không làm mất dữ liệu kế thừa |
| M3 — Nguồn và đối chiếu | Đánh giá quyền sử dụng, thu thập thí điểm, xử lý xung đột | Mỗi dữ liệu nhập có nguồn, thời điểm, patch, chế độ và tình trạng xác minh; kiểm soát nguồn trùng |
| M4 — Mở rộng nội dung | Tăng độ phủ chỉ số, công thức, luật, bản đồ, kinh tế và cơ chế | Đo độ phủ theo từng nhóm; đánh dấu thiếu và chưa kiểm chứng; không đặt ngưỡng tùy tiện |
| M5 — Phiên bản và chất lượng | Quy trình cập nhật patch, kiểm thử tự động, đóng gói và lịch sử thay đổi | Kiểm thử chạy thực tế, báo cáo tái lập, dữ liệu đóng gói có mã kiểm tra |
| M6 — Tích hợp | Kiểm tra sử dụng thử với Strategist, Laboratory và Yi Lab | Tương thích dữ liệu, không làm hỏng baseline hay khả năng offline; phê duyệt trước khi đổi phiên bản ghim |
| M7 — Phát hành | Phiên bản đầu tiên đủ phạm vi được duyệt | Tất cả điều kiện bắt buộc đạt, giới hạn công bố rõ, owner phê duyệt |

Các mốc là đề xuất kế hoạch, không phải lịch cam kết. Có thể nghiên cứu nguồn song song với M1; mọi nhập liệu phải qua kiểm tra quyền sử dụng. Phần mở rộng được ưu tiên theo nhu cầu và bằng chứng, không tuyên bố bao phủ hoàn toàn trò chơi nếu chưa đo được.

## Ranh giới
Dữ liệu sự thật và quan sát thuộc Core; diễn giải chiến thuật thuộc Strategist; mô phỏng thuộc Laboratory; giả thuyết nghiên cứu Master Yi thuộc Yi Lab. Kết quả thực nghiệm từ các dự án có thể trở về Core sau đánh giá bằng chứng độc lập.
