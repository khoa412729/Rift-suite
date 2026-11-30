# Đọc dữ liệu tham chiếu ngoại tuyến

Đây là công cụ thử nghiệm đọc gói nội bộ, không phải tích hợp sản phẩm. Chạy bằng Python chuẩn và không gọi mạng. Bắt buộc có SHA-256 được xác nhận từ lần CI tương ứng; mã này bảo vệ nội dung khi được lấy từ nguồn tin cậy, không tự chứng minh tính chính xác.

`python tools/reference_reader.py out/rift-core-reference.zip --sha256 <trusted-sha256> --entity ability:viktor-q --field damage.initial_ap_ratio --patch 7.3f --region global --mode standard_balance`

Trả về bản ghi đúng phạm vi và danh sách tham chiếu khác phạm vi, luôn không có giá trị chuẩn và không được kích hoạt runtime. Các ứng dụng giữ nguyên dữ liệu ghim. Cần kiểm tra runtime thật, các hợp đồng chuyển đổi và chấp thuận của owner trước mọi thay đổi pin. Xem integration/consumer_contract.json cho các commit nguồn đã khảo sát.

Khi có nhiều giá trị khác nhau trong cùng phạm vi, bộ đọc trả trạng thái disputed_reference và các bản ghi gốc; multiple_reference_scopes khi tồn tại nhiều nhóm đơn vị/cửa sổ thống kê. Không được lấy bản ghi đầu tiên làm giá trị chuẩn.
