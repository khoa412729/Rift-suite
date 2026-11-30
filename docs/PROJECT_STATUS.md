# Bảng điều hành — 30/11/2026

## Tình trạng
- M0: hoàn thành khởi động và kiểm tra tài liệu; chưa phải nghiệm thu phát hành sản phẩm.
- M1–M7: chưa triển khai trong Rift Core.
- Danh mục nguồn: 17 mục; tất cả đang ở trạng thái ứng viên, chưa nhập dữ liệu.
- Core R2: hai tệp đã biết nằm ở Rift Laboratory; chưa chuyển vào Rift Core.
- Kiểm thử tự động, CI, phát hành: chưa thiết lập/kiểm chứng; không có kết quả PASS.
- Không có thay đổi ở các repository phụ thuộc trong đợt này.

## Bằng chứng kiểm tra M0
- Commit `5f335c6e090003995910fa03e80f0db76b24392f`: đọc lại 6 tệp; 11 mã công việc duy nhất, các phụ thuộc hợp lệ; 17 mã nguồn duy nhất. Đã đối chiếu HEAD. Đây là kiểm tra tài liệu và cấu trúc, không phải kết quả CI.

## Ưu tiên tiếp theo
1. Chốt nguồn và kiểm tra quyền sử dụng dữ liệu kế thừa; lấy phiên bản nguồn bất biến và đối chiếu mã kiểm tra.
2. Nhập hai tệp Core R2 nguyên trạng nếu quyền và truy xuất nguồn cho phép.
3. Lập bảng thống kê dữ liệu đã có, thiếu, chưa xác minh và mâu thuẫn.
4. Thiết lập kiểm tra tự động, sau đó chuẩn hóa dữ liệu theo M2.

## Rủi ro chính
- Nguồn bên thứ ba chưa được kiểm tra đầy đủ về quyền sử dụng, khả năng truy cập, độ mới, phạm vi và tính độc lập.
- Core R2 thiếu nhiều công thức; bản kế thừa không đồng nghĩa với bản patch mới nhất.
- Chưa có bằng chứng thử nghiệm trực tiếp trong client được tiếp nhận.
- Tích hợp sớm có thể phá baseline các ứng dụng hiện hữu.

## Báo cáo với chủ dự án
Mỗi đợt: đã làm gì, tác dụng, bằng chứng kiểm tra, việc còn lại, vướng mắc, bước kế tiếp và quyết định lớn cần owner. Không báo phần trăm chung khi chưa có mẫu số đáng tin. Công việc chỉ được thực hiện khi có lượt tương tác hoặc cơ chế tự động được thiết lập rõ ràng.
