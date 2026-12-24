# R2 — Sử dụng nội bộ không cần sao chép

Owner đã cho phép thao tác liên quan R2 ngày 30/11/2026. Hai repo gốc khi đó đều riêng tư; Rift Suite, nơi đang giữ hai tệp R2 tại `laboratory/core/`, là repo công khai theo quyết định của owner (xác nhận 24/12/2026). R2 vẫn lưu nguyên trạng tại Rift-Laboratory, commit 395ca6787c14eb0f26b04c23a02ff5c56fdd3a5b. Không đưa bản thô vào gói tham chiếu, không đổi pin, không coi là dữ liệu hiện hành.

Nếu có bản checkout đã được cấp quyền, chạy:

```sh
python -m tools.r2_local_reader /path/to/Rift-Laboratory
```

Công cụ đọc hai tệp trực tiếp, kiểm tra byte length, SHA-256 và Git blob, xác nhận phiên bản và báo cáo tổng hợp; không ghi tệp hoặc gọi mạng. CI hiện chỉ chạy fixture tự tạo, không có token truy cập chéo private repo. Phân quyền của owner không thay cho điều khoản nguồn bên thứ ba; quyền sao chép hàng loạt hoặc công bố chưa xác lập. Repo công khai không làm thay đổi điều này: hai tệp R2 vẫn chưa được bên thứ ba cho phép phát tán.
