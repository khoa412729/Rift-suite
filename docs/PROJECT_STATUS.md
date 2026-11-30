# Bảng điều hành — Research batch C (30/11/2026)
- Main và repo phụ thuộc giữ nguyên. M1–M5 đang triển khai; hai blocker quyền và sao chép R2 chưa xử lý.
- 167 bản ghi tham chiếu, 66 thay đổi được công bố; 126 trường/12 nhóm. Thêm Rune 7.3b, phép bổ trợ, lính, trụ, luật Ranked và ngày công bố patch. Không đồng nhất ngày công bố với triển khai.
- WRstats ghi patch 7.3g nhưng khu vực/chế độ không rõ; Wild Rift Pocket danh sách phép chưa chốt patch. Không tự xác nhận Ranked hoặc độc lập.
- Thêm truy vấn đúng patch/khu vực/chế độ; dữ liệu khác phạm vi chỉ trả về danh sách tham khảo, không có giá trị chuẩn.
- CI trước: 56/56 ở e80c7d993908fbb4d827633b14e1d63e64c932ad, run 46442769041. Batch C chờ CI. 0 quan sát client, không có quyền nhập hàng loạt và không phát hành.
## Tiếp theo
Kiểm tra CI, nghiên cứu thống kê có thời gian/rank/role/sample rõ; mở rộng các cơ chế thực tế và đối chiếu độc lập; thiết lập phê duyệt thực nghiệm.