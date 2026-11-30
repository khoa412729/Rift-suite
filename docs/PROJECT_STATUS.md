# Bảng điều hành — Research batch C (30/11/2026)
- Main và repo phụ thuộc giữ nguyên. M1–M5 đang triển khai; hai blocker quyền và sao chép R2 chưa xử lý.
- 172 bản ghi tham chiếu, 66 thay đổi được công bố; 127 trường/12 nhóm. Thêm Rune 7.3b, phép bổ trợ, lính, trụ, luật Ranked và ngày công bố patch. Không đồng nhất ngày công bố với triển khai.
- WRstats ghi patch 7.3g nhưng khu vực/chế độ không rõ; Wild Rift Pocket danh sách phép chưa chốt patch. Không tự xác nhận Ranked hoặc độc lập.
- Thêm truy vấn đúng patch/khu vực/chế độ; dữ liệu khác phạm vi chỉ trả về danh sách tham khảo, không có giá trị chuẩn.
- CI trước: 56/56 ở e80c7d993908fbb4d827633b14e1d63e64c932ad, run 46442769041. Batch C 63/63 PASS ở b884e18c1612d05e5eac056182be19dd83d29829, run 46445458503. Batch D chờ CI. 0 quan sát client, không có quyền nhập hàng loạt và không phát hành.
- Thêm 5 bản ghi thống kê Ranked CN từ 3 nguồn, có ngày/bậc/vị trí/phạm vi, số trận chưa biết. 19 nguồn đã đánh giá sơ bộ; nguồn Wild Rift Core bên ngoài không liên quan repo, hạn chế tái sử dụng. Không đồng nhất thống kê nhiều bậc rank.
## Tiếp theo
Kiểm tra CI, nghiên cứu thêm nguồn thống kê có cỡ mẫu rõ; mở rộng các cơ chế thực tế và đối chiếu độc lập; thiết lập phê duyệt thực nghiệm.