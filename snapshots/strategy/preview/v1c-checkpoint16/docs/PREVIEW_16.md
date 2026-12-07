# Bản thử nghiệm v1c — Checkpoint 16

Bản preview theo yêu cầu của chủ dự án, không phải bản phát hành chính thức hoặc nghiệm thu release. HTML nguyên vẹn từ commit 0333d591a8d97f9718569256eb6ae28fb0d28bcc, SHA-256 được đối chiếu trước khi đính kèm. Không merge main, không thay đổi develop/v1c, không thay đổi visibility repository.

## Sử dụng
Tải Rift_Strategist_v1c_preview16.html và mở trực tiếp trong trình duyệt desktop (ưu tiên Chromium/Chrome). Ứng dụng chạy offline, có Draft, Build, Game Plan và Data. Không giải nén HTML, không cần cài đặt. Xuất dữ liệu cũ để sao lưu trước khi thử; dữ liệu localStorage có thể khác giữa đường dẫn file hoặc trình duyệt.

## Phạm vi
Rift Core R2, Ranked 7.3g, schema 91. Kiến thức cơ chế, ngưỡng sức mạnh, tổng hợp quyết định, các sửa lỗi phân vai và ưu tiên threat từ checkpoint 16.

## QA và giới hạn
CI: https://github.com/khoa412729/Rift-Strategy/actions/runs/46385277107 (PASS).
24/24 giả thuyết chiến thuật định tính, 130/130 kiểm tra uncertainty, 49.457 kiểm tra stress, 11/11 desktop Chromium file-origin; 195 bảng xếp hạng đối chứng không đổi.
6/13 release gates PASS, 6 PARTIAL, 1 BLOCKED. iOS/iPadOS Safari và Android vật lý chưa kiểm chứng; không có bằng chứng hiệu quả thắng trận thực nghiệm. Không phải bản stable.

Phản hồi lỗi: ghi lại tướng, vị trí, đội hình, Build mode, bước thao tác và kết quả mong đợi. Có thể gửi ảnh chụp hoặc dữ liệu draft đã xuất.
