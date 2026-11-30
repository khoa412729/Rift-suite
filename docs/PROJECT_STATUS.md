# Bảng điều hành — 30/11/2026
- M0 hoàn thành; M1, M2, M3 và phần nền M5 đang triển khai trên develop/m1. Main giữ nguyên.
- M1: kiểm kê sâu R2 chỉ đọc; 175 trang bị, 172 có giá số, 140 có mô tả hiệu ứng dạng chuỗi; 52 rune đều có giá trị cấp cao nhất dạng văn bản; 653/715 slot chưa có công thức. Không suy ra độ phủ thực tế toàn game. Rek'Sai vẫn chỉ là thông báo ra mắt trong hồ sơ nghiên cứu.
- M2: danh mục trường có kiểu và đơn vị cho 12 nhóm; công thức đơn giản và quy tắc hiệu ứng ở mức mô tả, không mô phỏng. Hồ sơ thử nghiệm kiểm tra patch, điều kiện, đo đạc và mã kiểm tra tệp; chưa có quan sát thật, chưa có cơ chế phê duyệt độc lập.
- M3: 18/18 nguồn có đánh giá sơ bộ; 4 có điều kiện, 6 hạn chế, 8 chưa rõ. Không có quyền thu thập hàng loạt được xác lập.
- M5: khởi tạo chuỗi phiên bản 7.3g kế thừa; kiểm tra liên kết và thay đổi trên dữ liệu mẫu. Chưa có lịch sử patch thực tế. Đã thêm ràng buộc phạm vi/giá trị bằng chứng và gói tham chiếu nội bộ tái lập, loại bỏ bản gốc R2 và quan sát thô; kiểm tra commit mới đang chờ.
- Run 46438720560 ở commit 7af9eba61780c78ba8707ece123aaabd4e5230fd: 21/21 bài kiểm tra thành công. Đợt này thêm các kiểm tra trường dữ liệu, hồ sơ quan sát và chuỗi patch; run 46439883063 ở cb71676292b5d25181b38f83277048e286a9125a: 40/40 đạt, đã đọc nhật ký; không mở khóa phát hành.
- Hai blocker quyền và sao chép R2 vẫn mở. Chưa sửa repo phụ thuộc, chưa phát hành, chưa có dữ liệu client xác minh.

## Tiếp theo
Kiểm tra CI của gói tham chiếu; mở rộng quy tắc chi tiết, hoàn thiện liên kết claim/patch và phê duyệt bằng chứng độc lập; thực hiện nghiên cứu nguồn ở mức từng trường; gói kiểm tra nội bộ có hash, không mở khóa phát hành.
