# Bảng điều hành — M1/M2/M3 song song (30/11/2026)
- M0 hoàn thành; main giữ nguyên. Nhánh develop/m1.
- M1: hai tệp R2 được ghim và kiểm tra hash ở đợt trước; chưa sao chép vì quyền tái sử dụng chưa rõ. Chênh lệch Rek'Sai đã giải thích bằng thông báo Riot 29/11, ngày ra mắt dự kiến 4/12 UTC; không tự sửa tệp gốc hoặc khẳng định Ranked.
- M2: bản nháp chuẩn ghi nhận tri thức cho 12 nhóm, tách phiên bản, khu vực, chế độ, nguồn và mức xác minh. Kiểm tra xung đột chỉ trên cùng phạm vi, không tự chọn giá trị chuẩn.
- M3: 18/18 nguồn đã có đánh giá sơ bộ, nhiều nguồn vẫn chưa rõ quyền sử dụng; chưa có nguồn được cấp quyền thu thập hàng loạt. TimLindeijer chưa chọn license; ry2x dùng số liệu Tencent CN. Wiki bị chặn truy xuất; không vượt giới hạn.
- Kiểm tra trước đợt này: run 46437607437 thành công ở a57a3dc7c043cc6564131e3a7ece3ee5f165487e. Run 46438380499: 20 bài, 1 lỗi định dạng patch; đã sửa và bổ sung kiểm tra hồi quy. Run 46438575297: lỗi bài kiểm tra cũ giả định còn nguồn chưa rà soát; sửa bài kiểm tra để loại một mục đã rà soát, vẫn kiểm tra đúng thiếu hồ sơ. Kết quả lần sửa cần xác nhận.
- Một bản ghi nghiên cứu có nguồn về lịch công bố, không phải dữ liệu gameplay chuẩn. Không có kiểm chứng client, chưa phát hành, không đổi repo khác.

## Ưu tiên
1. Kiểm tra CI và sửa lỗi nếu có. Mở rộng chuẩn định danh, đơn vị và schema riêng từng nhóm; thêm dữ liệu mẫu không lấy từ game.
2. Làm rõ quyền với từng loại dữ kiện thay vì coi toàn bộ website có chung giấy phép.
3. Đo độ phủ sâu hơn khi có căn cứ sử dụng; thêm quy trình nhận chứng cứ client; kiểm tra tương thích trước khi đổi pin.
