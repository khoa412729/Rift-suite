# Bảng điều hành — Research E/F/G/H (30/11/2026)
- Main và 3 repo phụ thuộc giữ nguyên. M0 hoàn thành, M1–M6 đang làm.
- 355 bản ghi, 149 thay đổi, 202 trường/12 nhóm; nghiên cứu combat, pháp sư, rune, trang bị; 19 nguồn đánh giá sơ bộ.
- Kiểm kê: 7.3g 119 bản ghi, 0 đúng Ranked Global; 29 standard_balance global, không suy ra Ranked. 14 chưa rõ patch, 5 thống kê chưa có cỡ mẫu; 0 client-verified/canonical.
- Tìm 3 nhóm mâu thuẫn cùng phạm vi tham chiếu (Gươm Vô Danh melee/ranged và Lethal Tempo ranged trong cùng trang); thêm hai kế hoạch thử nghiệm chưa thực hiện. Không chọn giá trị chuẩn.
- Offline reader, khảo sát 3 repo và phiếu đánh giá độc lập đã triển khai; chưa kiểm thử runtime, không đổi pin.
- Batch E 75/75, F 82/82, G 92/92 PASS ở 538e1994437a49a5b8fba199dc0bc1adec93c177, run 46447730377; batch H đang chờ. Hai blocker R2 vẫn mở; thêm blocker quan sát client. Phát hành BLOCKED.
## Tiếp theo
Nghiệm thu batch H; mở rộng nghiên cứu nguồn khác và giải quyết các khoảng trống patch/rank; thử nghiệm có chứng cứ khi có client; kiểm tra runtime 3 repo chỉ sau khi có hợp đồng và dữ liệu đủ điều kiện.