# Bảng điều hành — Research E/F (30/11/2026)
- M0 hoàn thành; M1–M6 có công việc đang triển khai; main và ba repo khác giữ nguyên.
- 311 bản ghi, 149 thay đổi báo cáo, 199 trường/12 nhóm; mở rộng combat/on-hit/rune và AP/AD/mana/kinh tế trong 7.3f. Bản ghi lịch sử không tự là hiện hành.
- 19 nguồn có đánh giá sơ bộ; 2 blocker quyền và sao chép R2; 0 quan sát client. Không có bản chuẩn.
- Khảo sát 3 repo ở commit bất biến, ghi yêu cầu giữ R2/offline. Đã tạo bộ đọc gói tham chiếu offline dùng SHA-256 từ nguồn tin cậy, trả về dữ liệu đúng phạm vi, không kích hoạt runtime. Chưa kiểm thử runtime của 3 sản phẩm.
- Batch E: 75/75 PASS tại c148dbcd68d711cb57d4b820bea7f980a7734627, run 46446958513; Batch F: 82/82 PASS ở 4451950bcfa01a19377af8c27b44b086d7d5b835, run 46447408775. Batch G chờ CI.
- Đã kiểm kê toàn bộ 311 bản ghi theo nguồn, phạm vi và thực trạng. 7.3g có 79 bản ghi, global Ranked đúng phạm vi 0, standard_balance global 29. Không xem đó là độ phủ game. 10 bản ghi chưa rõ patch; 5 thống kê thiếu cỡ mẫu; 0 client-verified/canonical.
- Thêm phiếu đánh giá độc lập kiểm tra mã bản nộp, người đánh giá, ngày và điều kiện. Chưa có phiếu thật, không tự nâng mức xác minh. Tách cả cửa sổ thống kê Ranked khi đối chiếu.
## Tiếp theo
Nghiệm thu reader; mở rộng kiểm tra nguồn và tình trạng thiếu dữ liệu; hoàn thiện quy trình đánh giá độc lập, không nâng cấp bằng chứng khi chưa có quan sát.