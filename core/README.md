# Core

Đầu vào của suite: dữ kiện của 144 tướng, 116 trang bị, 34 ngọc và 9 phép bổ trợ, theo bản 7.3i. Core không kết luận, không chấm điểm, không gán nhãn vai trò; đó là việc của Lab. Chỉ thêm một dữ kiện khi Lab cần nó để trả lời một câu hỏi.

| File | Nội dung |
|---|---|
| `champions.json` | Chỉ số gốc và năm chiêu `P Q W E R`, mỗi tướng một dòng |
| `items.json`, `runes.json`, `spells.json` | Chỉ số và hiệu ứng |
| `words.json` | Nghĩa của mọi từ dùng trong các file trên |

Lịch bản đồ, tỉ lệ thắng và khắc chế đã đối chiếu vẫn nằm ở `app/data/` (`map.json`, `meta.json`, `counters.json`).

## Cách ghi

`base` gồm máu, sát thương, giáp, kháng phép, tốc độ đánh (đều là `cấp 1~cấp 15`), tốc độ chạy, tầm đánh, hệ số tốc độ đánh.

`mana` gồm năng lượng tối đa và lượng hồi mỗi 5 giây, đều là `cấp 1~cấp 15`. Tướng không có dòng này thì không dùng năng lượng.

| Ký hiệu | Nghĩa |
|---|---|
| `20~140` | từ bậc đầu tới bậc cuối của chiêu |
| `L55~130` | theo cấp tướng, từ cấp 1 tới 15; chỉ có một số là chưa biết mức cuối |
| `p` `m` `t` | sát thương vật lý, phép, chuẩn. `a` là theo loại thích ứng, `x` là chỉ số thích ứng |
| `+60ad` | cộng 60% của chỉ số: `ad ap mana`, `bad bar bmr bhp` là phần cộng thêm, `ar mr` là tổng, `own` là máu mình, `base` là sát thương gốc, `max cur miss` là máu tối đa, hiện tại, đã mất của mục tiêu |
| `9/6` | tướng đánh gần / tướng đánh xa |
| `*3` | số lần trúng |
| `n:` `a:` `s:` `3:` | ở đòn đánh kế tiếp, mỗi đòn đánh, mỗi giây, mỗi ba đòn đánh |
| `o:` `b:` `u:` `c:` `low:` | một lần mỗi lượt hồi, đòn đánh sau khi dùng chiêu, khi dùng chiêu cuối, mỗi lần dùng chiêu, khi còn ít máu |
| `slow40x2` | hiệu ứng, trị số, số giây |
| `over3` `for5` | sát thương trải trong 3 giây, tác dụng trong 5 giây |
| `cd14~8` `ch2` | hồi chiêu; tích được 2 lần. `cd?` là chưa biết hoặc không tính theo thời gian |
| `mp55~70` `s:mp12` | năng lượng tiêu hao mỗi lần dùng, mỗi giây khi đang bật. Chiêu cuối không ghi vì Lab chưa cần |
| `r450` | tầm có nguồn. `@1`–`@4` là tầm ước lượng: sát người, trung bình, xa, rất xa |
| `?` ở cuối | phỏng đoán, chưa có nguồn |

`lab/read.js` là chỗ duy nhất đọc ký hiệu này.

Khi game ra bản mới, `node app/tools/read-patch.mjs LINK_BÀI_VIẾT` thay những số cũ tìm thấy trong Core bằng số mới và cho biết còn bao nhiêu dòng phải tự đọc.

## Nguồn

- Số liệu theo bậc chiêu, trang bị và ngọc: [wrpocket.app](https://wrpocket.app/), giấy phép CC BY-NC 4.0. Dữ kiện được ghi lại bằng ký hiệu riêng, không chép câu chữ.
- Năng lượng tiêu hao của từng chiêu: wrpocket.app. Năng lượng tối đa, lượng hồi, giờ xuất hiện và hồi lại của bùa: League of Legends Wiki. Mức cấp 1 của Cho'Gath, K'Santé, Skarner, Sylas, Taliyah, Yunara là ước lượng.
- Tầm đánh và tầm chiêu: [League of Legends Wiki](https://wiki.leagueoflegends.com/en-us/WR:Wild_Rift), giấy phép CC BY-SA 3.0.
- Cách hoạt động của từng chiêu: ảnh chụp trong game do chủ dự án cung cấp ở bản 7.3h, cập nhật theo thông báo 7.3i của Riot.
- 188 chiêu có tầm ước lượng và các chỗ có dấu `?` là phán đoán của dự án.
