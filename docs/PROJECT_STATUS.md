# Bảng điều hành — M1 (30/11/2026)

- M0 hoàn thành. M1 đang triển khai trên develop/m1; main chưa thay đổi.
- Đã chốt hai tệp Core R2 từ Rift Laboratory tại commit 395ca6787c14eb0f26b04c23a02ff5c56fdd3a5b. Cả hai mã SHA-256 và dung lượng tính lại đều trùng bản ghim.
- Đã kiểm kê trực tiếp: 143 tướng/715 slot trong Champion Knowledge, 144 tướng trong Data Pack, 175 bản ghi đồ, 52 bản ghi rune, 215 tham chiếu nguồn. Rek'Sai chỉ có trong Data Pack; Hwei/Sylas thiếu tốc độ đánh cơ bản; 62 slot có thành phần công thức. Không suy ra độ phủ toàn game.
- Đã mở rộng danh mục 18 nguồn và xem xét sơ bộ điều khoản 5 nguồn. 13 nguồn chưa xem xét. Quyền sao chép nguyên gói R2 chưa xác định, do vậy chỉ lưu tham chiếu bất biến và số liệu kiểm kê, chưa sao chép tệp gốc.
- Đã viết kiểm tra hồ sơ và 7 bài kiểm thử; 7/7 đạt ở [lần kiểm tra 46433717154](https://github.com/khoa412729/Rift-Core/actions/runs/46433717154), commit 5d9d3950d1da551012b8cdad1bf599630b3eaf20. Nhật ký xác nhận kiểm tra hồ sơ PASS; sao chép gốc và phát hành BLOCKED, chưa kiểm chứng client. Đây không phải nghiệm thu nội dung game.

## Ưu tiên tiếp theo
1. Duy trì kiểm tra tự động; thực hiện kiểm tra dữ liệu sâu hơn khi quyền sử dụng đã rõ.
2. Xem xét nguồn/điều khoản còn lại; xác định hướng dùng dữ kiện tối thiểu, trích dẫn, thực nghiệm và phần nội dung được phép tái sử dụng.
3. Xác minh Rek'Sai, Hwei, Sylas và các vùng dữ liệu thiếu; tiếp tục chuẩn hóa bằng dữ liệu mẫu tự tạo, không sao chép nguồn chưa được phép.
4. Chỉ nhập bản gốc khi có căn cứ phù hợp; không thay đổi các repo phụ thuộc.

## Tài liệu
- baseline/r2_manifest.json: địa chỉ nguồn bất biến và mã kiểm tra.
- baseline/r2_coverage.json: số liệu kiểm kê và mâu thuẫn.
- sources/rights_review.json: hạn chế sử dụng và việc còn lại.
- management/backlog.json: trạng thái từng đầu việc.
