# Core

Đầu vào của suite: dữ kiện của 144 tướng, 118 trang bị, 48 thành phần, 52 ngọc, 9 phép bổ trợ và bản đồ, theo bản 7.3i. Core không kết luận, không chấm điểm, không gán nhãn vai trò; đó là việc của Lab. Core giữ đủ dữ kiện về game mà dự án đã có; dữ kiện nào chưa làm thay đổi lời khuyên thì không hiện ra màn hình.

| File | Nội dung |
|---|---|
| `champions.json` | Chỉ số gốc và năm chiêu `P Q W E R`, mỗi tướng một dòng |
| `items.json`, `runes.json`, `spells.json` | Chỉ số và hiệu ứng |
| `shop.json` | `parts` là thành phần, `paths` là công thức ghép, `grown` là bản nâng cấp hoặc biến đổi của trang bị và giày |
| `map.json` | Bãi quái, mục tiêu lớn, lợi ích từng loại Rồng, trụ, lính, địa hình, luật Trừng Phạt và tiền thưởng. `unsure` ghi những chỗ các nguồn chưa thống nhất; từ ngày 29/12/2026 không còn chỗ nào |
| `words.json` | Nghĩa của mọi từ dùng trong các file trên |

Tỉ lệ thắng và khắc chế đã đối chiếu nằm ở `app/data/` (`meta.json`, `counters.json`), vì đó là số liệu trận đấu chứ không phải dữ kiện của game. Bảng chính là nhóm Cao Thủ trở lên của Tencent, chỉ ghi tướng được chọn từ 1%; phần `few` ghi tướng không có trong bảng chính, lấy ở nhóm khác của Tencent hoặc ở [WRstats](https://wrstats.app/en/champions/nilah/dragon), mỗi dòng nói rõ lấy ở đâu.

## Cách ghi

`base` gồm máu, sát thương, giáp, kháng phép, tốc độ đánh (đều là `cấp 1~cấp 15`), tốc độ chạy, tầm đánh, hệ số tốc độ đánh.

`mana` gồm năng lượng tối đa và lượng hồi mỗi 5 giây, đều là `cấp 1~cấp 15`. Tướng không có dòng này thì không dùng năng lượng.

| Ký hiệu | Nghĩa |
|---|---|
| `20~140` | từ bậc đầu tới bậc cuối của chiêu |
| `L55~130` | theo cấp tướng, từ cấp 1 tới 15 |
| `p` `m` `t` | sát thương vật lý, phép, chuẩn. `a` là theo loại thích ứng, `x` là chỉ số thích ứng |
| `+60ad` | cộng 60% của chỉ số: `ad ap mana`, `bad bar bmr bhp bmana` là phần cộng thêm, `ar mr` là tổng, `own` là máu mình, `base` là sát thương gốc, `max cur miss` là máu tối đa, hiện tại, đã mất của mục tiêu |
| `x12 adaptap24` | chỉ số thích ứng cho 12 sức mạnh công kích hoặc 24 sức mạnh phép thuật |
| `crit25 critdmg30` | 25% tỉ lệ chí mạng, cộng 30 điểm phần trăm sát thương khi chí mạng |
| `antishield40/25+10bad` | giảm lá chắn 40% hoặc 25%, cộng 10 điểm phần trăm mỗi 100 sức mạnh công kích cộng thêm |
| `9/6` | tướng đánh gần / tướng đánh xa |
| `*3` | số lần trúng |
| `n:` `a:` `s:` `3:` | ở đòn đánh kế tiếp, mỗi đòn đánh, mỗi giây, mỗi ba đòn đánh |
| `o:` `b:` `u:` `c:` `low:` | một lần mỗi lượt hồi, đòn đánh sau khi dùng chiêu, khi dùng chiêu cuối, mỗi lần dùng chiêu, khi còn ít máu |
| `slow40x2` | hiệu ứng, trị số, số giây |
| `over3` `for5` | sát thương trải trong 3 giây, tác dụng trong 5 giây |
| `cd14~8` `ch2` | hồi chiêu, tích được 2 lần. Với chiêu của tướng có nhiều lượt, `cd` tính thời gian tích lại một lượt |
| `fixedrank` | đã có từ cấp 1 và không nhận điểm nâng. Jayce có năm bậc ở mỗi chiêu cơ bản ([Wiki Tốc Chiến](https://wiki.leagueoflegends.com/en-us/WR:Jayce), [Riot 2.6](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-2-6/)). Cấp 5 nâng tiếp chiêu ưu tiên, phù hợp với [thứ tự nâng tham khảo](https://thenexus.store/wild-rift/champions/jayce). Chiêu đổi dạng của Nidalee vẫn tăng bậc |
| `refill45` | Trừng Phạt tích lại một lượt sau 45 giây. Riêng phép này `cd` là thời gian giữa hai lần dùng |
| `nocd` | không hồi theo thời gian: phải đủ nộ, đủ cộng dồn hoặc nhặt được |
| `mp55~70` `s:mp12` | năng lượng tiêu hao mỗi lần dùng, mỗi giây khi đang bật. Chiêu cuối không ghi vì Lab chưa cần |
| `r450` | tầm có nguồn. `@1`–`@4` là tầm ước lượng: sát người, trung bình, xa, rất xa |
| `slow40` cạnh `stun1` | một chiêu có nhiều tác dụng thì ghi đủ, kể cả làm chậm đi kèm khống chế |
| `cond` | phải đủ điều kiện mới có |
| `aimed` / `shot` | chọn thẳng mục tiêu / phải nhắm hướng nên né được. Chiêu tỏa quanh mình thì không ghi cả hai |
| `first` / `firstc` | dừng ở đơn vị đầu tiên, lính chắn được / chỉ dừng ở tướng đầu tiên. Không ghi là xuyên qua |
| `bolt` | đạn bay: tường gió của Yasuo, khiên của Braum, vòng kiếm của Samira chặn được. Tia sáng, sóng trên mặt đất và cú lao bằng thân mình thì không |
| `needshit` / `terrain` | phải trúng địch mới lướt tới hoặc nhận hiệu ứng / trúng địa hình cũng lướt tới được |
| `perm:armor25~40%` | phần giáp do nội tại của chiêu, vẫn có khi chưa bật chiêu |
| `truehalf` | một phần sát thương thành chuẩn; không nguồn nào ghi tỉ lệ nên Lab tính một nửa |
| `?` ở cuối | phỏng đoán, chưa có nguồn |

`lab/read.js` là chỗ duy nhất đọc ký hiệu này.

Khi game ra bản mới, `node app/tools/read-patch.mjs LINK_BÀI_VIẾT` thay những số cũ tìm thấy trong Core bằng số mới và cho biết còn bao nhiêu dòng phải tự đọc.

## Nguồn

- Số liệu theo bậc chiêu, trang bị và ngọc: [wrpocket.app](https://wrpocket.app/), giấy phép CC BY-NC 4.0. Dữ kiện được ghi lại bằng ký hiệu riêng, không chép câu chữ.
- Năng lượng tiêu hao của từng chiêu: wrpocket.app. Năng lượng tối đa, lượng hồi, giờ xuất hiện và hồi lại của bùa: League of Legends Wiki. Mức cấp 1 của Cho'Gath, K'Santé, Skarner, Sylas, Taliyah, Yunara từng là ước lượng, nay khớp với [WildRiftFire](https://www.wildriftfire.com/).
- Tầm đánh và tầm chiêu: [League of Legends Wiki](https://wiki.leagueoflegends.com/en-us/WR:Wild_Rift), giấy phép CC BY-SA 3.0. Tầm đánh của Cho'Gath, Rek'Sai, Sylas: [Wild Rift Core](https://wildriftcore.com/en/champions/), đọc ngày 28/12/2026. Tầm đánh của Skarner 175, Vel'Koz 550, Yunara 600: đo từ ảnh phòng tập của chủ dự án ngày 29/12/2026, cùng cách đo với tầm chiêu ở dưới (kết quả đo là 172, 549, 599); hai trang trên bỏ trống hoặc chép nhầm số của Ahri.
- Bảy tầm chiêu bổ sung ngày 28/12/2026. Theo thông báo của Riot: chiêu 3 của Katarina 600 (2.2b); chiêu 3 của Xin Zhao 550 (1.0a), riêng mục tiêu đang bị thách đấu là 850 (2.3); chiêu 2 của Xin Zhao 800 (2.3); chiêu cuối của Amumu 475 (2.6); chiêu 1 của Veigar 900 (7.2d). Theo League of Legends Wiki: chiêu 2 của Urgot 400, chiêu cuối của Urgot 2500. Lịch sử cập nhật từng tướng trên [Rift Patch Notes](https://www.riftpatchnotes.com/) không ghi lần đổi nào sau đó.
- Mười hai tầm chiêu đo từ ảnh phòng tập của chủ dự án ngày 29/12/2026: chiêu 1 của Aatrox 550 và Gwen 400; chiêu 2 của Lillia 500, Sylas 400 và Veigar 750; chiêu 3 của Kha'Zix 625 (chưa tiến hóa), Lissandra 1025, Renekton 450 và Veigar 600; chiêu cuối của Fizz 1150, Veigar 650 và Volibear 700.
  - Cách đo: dựng góc máy từ bảy vòng tầm của Veigar, lấy chiêu 1 bằng 900 làm thước, rồi khớp vòng tầm trong từng ảnh. Số đo lệch dưới 3 đơn vị so với bội số của 25 gần nhất; chiêu nào có hai ảnh thì hai ảnh ra cùng một số.
  - Tầm tính tới tâm chiêu, không cộng bán kính vùng ảnh hưởng. Chiêu 1 của Aatrox ghi tầm của lần bấm đầu; lần hai là 525, lần ba đặt vùng đánh cách mình 200.
  - Chiêu 2 của Nunu & Willump không có tầm cố định: vòng trên màn hình chỉ để chọn hướng, cầu tuyết lăn khoảng 12 giây. Core giữ mức `@4`.
  - Chiêu cuối của Volibear không cản được trong lúc nhảy (`unstoppable`), theo ảnh cùng ngày.
- Hệ số tốc độ đánh của Rek'Sai và Sylas chưa có trang nào ghi thẳng, nên tính ngược từ tốc độ đánh cấp 1, cấp 15 và mức tăng 2% mỗi cấp: 0,625 và 0,645. Mức tăng của Rek'Sai lấy từ thông báo 7.3h của Riot, của Sylas từ Wild Rift Core.
- Cách hoạt động của từng chiêu: ảnh chụp trong game do chủ dự án cung cấp ở bản 7.3h, cập nhật theo thông báo 7.3i của Riot.
- Thành phần, công thức và 18 ngọc thêm sau: ảnh chụp trong game của chủ dự án, đối chiếu với dữ liệu nhà phát hành Tencent bản 7.3 (phần số của nguồn này đã cũ nên chỉ dùng phần mô tả). Tên tệp hình lấy theo Data Dragon của Riot.
- Chiêu cuối Janna đẩy lùi khi kích hoạt rồi hồi 50/75/100 máu mỗi giây, thêm 30% sức mạnh phép thuật mỗi giây trong 3 giây. Core ghi tổng cả 3 giây. Từ [4.3d](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-4-3d/), Janna di chuyển tự do sau khi tung chiêu. Đối thủ không thể ngắt chiêu đang hồi máu bằng khống chế.
- Hàng thời gian tích trữ của Amumu, Caitlyn, Milio, Vel'Koz, Vi và Zilean trong ảnh 7.3h cho biết số giây để hồi thêm một lượt ở từng bậc. Chiêu 2 Caitlyn còn được Riot xác nhận tại [7.2d](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2d/). Lab ước tính số lần dùng trong một giao tranh, chưa xét khoảng cách tối thiểu giữa hai lần liên tiếp.
- Đối chiếu ghi chép chiêu của chủ dự án trong [bản lưu 7.3h](https://github.com/khoa412729/Rift-suite/blob/64d91ffc93911e1302332afd613bc03d19caf4e1/core/knowledge/champion_mechanics.json) với [các hàng chỉ số theo bậc](https://github.com/khoa412729/Rift-suite/tree/64d91ffc93911e1302332afd613bc03d19caf4e1/core/research/champion-ocr/2026-12-23/qa-full).
  - Có sáu công thức mà trị số cơ bản và hệ số trùng nhau ở bậc đầu. Với lá chắn chiêu cuối Kai'Sa, [7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/) xác nhận chỉ tăng lượng cơ bản và hệ số sức mạnh công kích. Với giáp chiêu 2 Rammus, ảnh ghi 30 điểm cộng thêm 30% giáp ở bậc đầu. Dãy tăng lên 60% là hệ số theo [7.3a](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3a/).
  - Ảnh ghi riêng dãy điểm cơ bản, hệ số cố định khớp mô tả của [Lee Sin](https://www.riftpatchnotes.com/champion/lee-sin), [Lulu](https://www.riftpatchnotes.com/champion/lulu), [Zilean](https://www.riftpatchnotes.com/champion/zilean) và [Senna](https://www.riftpatchnotes.com/champion/senna). Chiêu 2 Lee Sin chỉ tạo lá chắn cho mình khi có địch gần nơi đáp. Lấy số điểm lá chắn của Lee Sin theo [7.2b](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2b/) và sát thương chiêu 1 Senna theo [7.3b](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3b/) vì trang đối chiếu còn ghi số cũ.
  - Warwick hồi 42,5–80% sát thương chiêu 1 và 100% sát thương chiêu cuối. Số 100–450 của chiêu cuối là sát thương gốc.
  - Chiêu cuối Ekko có phần sát thương phép và hồi máu với hệ số khác nhau. Chỉ ghi hồi máu cơ bản và hệ số sức mạnh phép thuật, chưa cộng phần phụ thuộc lượng máu vừa mất. Chiêu 2 Norra có cả sát thương và hiệu ứng đưa mục tiêu sang chiều khác.
  - Hàng chỉ ghi thời gian được ghép với mô tả ở bậc đầu. Giữ riêng thời gian vùng khói Akali, màn sương Senna, vùng giam Camille, tầm nhìn Twisted Fate, tăng tốc Garen và Sivir, làm chậm Vel'Koz và Senna. Với chiêu 1 Senna, [4.0b](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-4-0b/) ghi rõ 15% làm chậm cộng 10 điểm phần trăm mỗi 100 sức mạnh công kích cộng thêm, 6 điểm phần trăm mỗi 100 sức mạnh phép thuật. Khi nhận diện phối hợp từ làm chậm, Lab mới xét mức cơ bản.
  - Các hàng thời gian khống chế tách khỏi mức làm chậm. Chiêu cuối Gnar làm chậm hoặc choáng khi đẩy trúng tường. Trói của Hwei thuộc dạng con mắt. Chiêu 2 [Evelynn](https://www.riftpatchnotes.com/champion/evelynn) làm chậm hoặc mê hoặc tùy thời gian nguyền. Chiêu cuối [Nautilus](https://www.riftpatchnotes.com/champion/nautilus) hất tung 1 giây, đồng thời choáng 1/1,5/2 giây. Lab tính một lần khống chế và giữ phần hất tung khi giảm hoặc giải choáng. [Ảnh 11/12](https://github.com/khoa412729/Rift-suite/blob/64d91ffc93911e1302332afd613bc03d19caf4e1/core/evidence/owner_client_tooltip_intake_2026-12-11_items2.json) ghi hạn chế này ở Đao Thủy Ngân và Chuông Bảo Hộ Mikael. Ảnh Thanh Tẩy không liệt kê ngoại lệ, nên cần thử riêng phép này.
  - Thời gian tích lại chiêu 2 và làm chậm của chiêu 3 Kalista, làm chậm của chiêu cuối Braum, Brand, Lissandra đều đổi theo bậc. Không đổi thời gian làm chậm khi chỉ có bằng chứng về mức làm chậm.
  - Năng lượng trong hệ số chiêu là tổng của Kassadin, riêng Ryze tính phần cộng thêm. Nội tại Ryze tăng 10% năng lượng mỗi 100 sức mạnh phép thuật. Chiêu 2 khớp [7.2c](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2c/). Lab dùng cùng mức tăng trưởng giữa trận như máu và sát thương, đổi chỉ số trang bị một lượt rồi mới tính nội tại, tránh đổi qua lại.
  - Jax nhận kháng khi chiêu cuối trúng tướng. Wukong tích giáp khi gây sát thương lên tướng. Phần này có ích sau tiếp xúc. Garen, Malphite, Olaf và Poppy lại hưởng kháng từ nội tại của chiêu. Kháng phép của Poppy giữ cách đọc theo phần trăm, ảnh thiếu ký hiệu. Chiêu 2 Braum tăng riêng theo giáp và kháng phép cộng thêm trong 3 giây. Thời gian tăng kháng của Gwen và giáp của Graves đều là 4 giây.
  - Nội tại Ornn tăng cả máu, giáp, kháng phép cộng thêm. Lab cộng nội tại trước hệ số nhân tổng của trang bị và ngọc. Cần kiểm tra thứ tự tương tác trong game. [Nội tại Olaf](https://www.riftpatchnotes.com/champion/olaf) hút máu theo sát thương vật lý, đạt tối đa khi mất 70% máu.
  - Chiêu 2 của [Dr. Mundo](https://www.riftpatchnotes.com/champion/dr-mundo) hồi 30–45% sát thương đã chịu trong 4 giây nếu trúng tướng hoặc quái lớn, một nửa mức đó nếu trượt. Chiêu cuối tăng máu theo phần máu đã mất và hồi dần 15–55% máu tối đa trong 10 giây. Lab ước lượng sát thương nhận trong lúc bật chiêu 2 từ chính địch của trận này.
- Các chữ số của trang bị đối chiếu với [ghi chép ảnh 11/12/2026](https://github.com/khoa412729/Rift-suite/blob/64d91ffc93911e1302332afd613bc03d19caf4e1/core/evidence/owner_client_tooltip_intake_2026-12-11_items3.json).
  - [7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/) đặt hệ số chí mạng cơ bản là 2,3 khi có Vô Cực Kiếm. Băng Giáp và Băng Giáp Vĩnh Cửu đổi 15% năng lượng tối đa thành máu. [7.3a](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3a/) đặt hồi hiệu ứng Mũi Tên Yun Tal ở 25 giây. Lab tính tối đa 25% tỉ lệ chí mạng đã tích, chưa tính tốc độ tích theo trận.
  - Khiên Băng Randuin chỉ giảm sát thương vật lý chí mạng. Tim Băng giảm tốc độ đánh 25%, Giáp Cai Ngục giảm 15% khi bị đánh. Phép so sánh trang bị giả định đối thủ ở trong phạm vi tác dụng.
  - Vọng Âm Hòa Điệu chuyển 30% lượng hồi hoặc 35% lá chắn sang đồng minh có tỉ lệ máu thấp nhất trong tầm 800. Nếu không có ai trong tầm thì cộng cho người nhận đầu tiên.
  - Món giảm hồi máu đủ bộ giảm 50%, thành phần giảm 40%, đều trong 3 giây. Cần gây đúng loại sát thương hoặc bị đánh theo mô tả từng món. Kiếm Ác Xà có hệ số và giới hạn tùy tầm đánh. Đinh Ba Hải Tinh giảm ít hơn với chiêu diện rộng, Lab lấy trung bình theo số lượt trúng ước lượng của hai loại chiêu.
- Ngọc theo [ghi chép ảnh 10/12/2026](https://github.com/khoa412729/Rift-suite/blob/64d91ffc93911e1302332afd613bc03d19caf4e1/core/evidence/owner_client_tooltip_intake_2026-12-10.json). Giáp Cốt ghi tổng ba lần chặn. Ngọc có mức thích ứng riêng theo công vật lý và phép thì giữ cả hai. Lan Tràn tính tại mốc đủ 30 cộng dồn, khi đó đã có 90 máu trước khi cộng 3%. Số cộng dồn thực tế phụ thuộc trận. Hồi Aery phụ thuộc lúc quay về, Bước Chân Thần Tốc phụ thuộc lúc tích đủ, thời gian tích Chinh Phục và Nhịp Độ Chết Người tùy số đòn trúng. Các mốc giây này đều là ước lượng.
- Chín phép bổ trợ có thời gian hồi trong ghi chép từ ảnh ngày 10/12/2026 của chủ dự án. Trừng Phạt có hai lượt, hồi một lượt sau 45 giây và cần cách nhau ít nhất 10 giây. Dịch Chuyển vận 3,5 giây và chỉ tới công trình trong 6 phút đầu theo [6.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-6-2/), hồi sau 180 giây theo [7.3h](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3h/). Thiêu Đốt giảm 60% hồi máu trong 5 giây, khớp [2.4](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-2-4/) về mức giảm.
- [Urgot](https://wildrift.leagueoflegends.com/en-us/champions/urgot/) kích nội tại bằng đòn đánh hoặc chiêu 2. Chiêu tự nhắm trong tầm, bắn suốt 4 giây, gây 70% hiệu ứng trên đòn đánh theo [4.2a](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-4-2a/) và bản lưu 7.3h. Nhịp 3 phát mỗi giây và hồi riêng từng chân theo [Wiki Tốc Chiến](https://wiki.leagueoflegends.com/en-us/Template:WR_Data_Urgot/Purge) và [nội tại](https://wiki.leagueoflegends.com/en-us/Template:WR_Data_Urgot/Echoing_Flames). Thời gian hồi mỗi chân giảm 15, 8, 4 rồi 2 giây theo cấp. Core ghi hai đầu, Lab lấy trung bình 8,5 giây ở giữa trận nên có thể đánh giá thấp tần suất bắn. Lab dùng 12 phát mỗi lượt, không tính thêm phát ở biên. Mỗi hai phát kích nội tại một lần là ước lượng, giới hạn theo sáu chân và thời gian hồi. Chưa mô phỏng hướng di chuyển, thứ tự đánh dấu hay chế độ bật liên tục ở bậc cuối.
- Nội tại Jhin theo [Riot 7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/) và [7.3b](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3b/). Mỗi 1% tốc đánh cộng thêm, 1% tỉ lệ chí mạng và một cấp lần lượt tăng 0,3%, 0,4% và 3% sức mạnh công kích. Viên thứ tư chắc chắn chí mạng. Đòn chí mạng gây 85% mức thường. Thời gian nạp 2,5 giây theo [Wiki Tốc Chiến](https://wiki.leagueoflegends.com/en-us/WR:Jhin), cần kiểm trên bản đang chơi. Lab lấy nhịp bắn trung bình khi bắn liên tục. Chưa tính cách giữ viên cuối hoặc nạp đạn trong lúc dùng chiêu. Phần sát thương theo máu đã mất đạt trần ở cấp 10, mô hình giữa trận vẫn xấp xỉ bằng trung bình hai đầu.
- Dấu `noaa` cho biết không đánh thường trong lúc dùng chiêu. Lab trừ thời gian này theo `over` khi tính đòn đánh, riêng `over` không đủ để kết luận. Với chiêu cuối Jhin, bốn giây là ước lượng bắn cả loạt, không phải thời gian tối đa có thể ngắm. Thời gian giữ hay hủy chiêu cần kiểm trong trận.
- Graves có tốc độ đánh cơ bản và hệ số cùng bằng 0,7, không có phần cộng thêm ở cấp 1, tăng 2,1% mỗi cấp theo bảng cuối [7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/). [7.3f](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3f/) chỉ đổi giáp. [Lịch sử thay đổi của Graves](https://www.riftpatchnotes.com/champion/graves) không ghi lần thay đổi nào mới hơn. Nội tại trong ảnh 7.3h và trang này đều cho 144% sức mạnh công kích khi trúng cả bốn viên ở cấp 1. Core cộng riêng phần vượt đòn đánh gốc, từ 44% tới 100%. Chưa mô phỏng nạp đạn hay số viên thực sự trúng.
- Bản đồ: thông báo cập nhật 6.0, 6.2, 7.2c, 7.3, 7.3a, 7.3b, 7.3d, 7.3f, 7.3h của Riot và ảnh chụp trong game của chủ dự án ngày 10/12/2026. Giờ xuất hiện và hồi lại của bùa lấy từ [League of Legends Wiki](https://wiki.leagueoflegends.com/en-us/WR:Monster).
- Hồi năng lượng mỗi giây trong rừng và trên sông của Trừng Phạt theo Riot [3.5](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-3-5/). Bùa Xanh thường theo [3.2](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-3-2/) hồi 10 cộng 1% năng lượng tối đa mỗi giây, thêm 15 điểm hồi kỹ năng. `lastReported` ghi bản dùng làm căn cứ, chưa xác nhận lượng hồi ở 7.3i. Cần xem riêng khi có và chưa có bùa trong game.
- Trừng Phạt theo [7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/) của Riot. Cộng dồn tài nguyên trong `rules.smite` khác lượt dùng phép. Sau khi tiêu đủ 20 cộng dồn, `after` ghi chu kỳ mới 30 giây và phần trăm tốc chạy trong rừng, trên sông. Bản này còn nêu thêm 20 vàng mỗi bãi sau mốc đó. [7.3f](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3f/) hạ vàng khi tiêu cộng dồn xuống 30 hoặc 55 nếu đủ điều kiện gỡ chênh lệch. Cần kiểm tra trong game khoản thêm 20 vàng có còn áp dụng cùng mức mới. Vì vậy `campGold` ghi riêng số được công bố ở 7.3, chưa cộng vào tiền của người chơi.
- Đốt quái tính mỗi giây, còn tối đa hai lần sau khi ngừng đánh. Sát thương gốc theo [7.3a](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3a/) rồi 7.3f. Hệ số giáp và kháng phép cộng thêm đều 20% theo 7.3f. Hệ số máu cộng thêm lấy 4% theo ảnh của chủ dự án ngày 10/12/2026, khác 3% trong bài tiếng Anh 7.3 trước đó. Hồi mỗi giây khi đánh quái tách khỏi hồi khi hạ quái lớn. Chưa dùng các mốc này để suy thời gian dọn rừng.
- Năm chỗ trên bản đồ từng có nguồn ghi khác nhau, bốn chỗ đầu chốt ngày 28/12/2026 sau khi đọc thông báo từ 7.3 tới 7.3i:
  - Giáp sau khi vỡ một lớp giáp trụ: 20 trong 10 giây. Bản 7.3 đặt 30 trong 20 giây, bản 7.3a giảm xuống. Ảnh trụ ngoài còn ghi đúng số của bản 7.3, tức phần hướng dẫn trong game chưa cập nhật.
  - Rồng Nước: hồi 2,8% máu đã mất mỗi 5 giây. Mức 2% là số trước bản 7.2c.
  - Baron Nashor: hồi lại sau 3 phút 30 giây, theo thông báo 6.0. Các thông báo lớn sau đó và mọi bản 7.3 không đổi số này; chưa đọc hết các bản nhỏ từ 6.0a tới 7.2e.
  - Biến về: đứng yên 6 giây, có bùa của Baron thì 3 giây. Mức 3 giây có trong ảnh; mức 6 giây lấy từ [League of Legends Wiki](https://wiki.leagueoflegends.com/en-us/WR:Recall), trang duy nhất ghi mức có bùa khớp với ảnh. Chưa thấy Riot công bố số này.
  - Bùa của Baron đầu tiên: 120 giây như các lần sau. Bản 6.2 từng giảm lần đầu xuống 90 giây; bản 7.0 làm lại bùa mà không ghi số giây. Ảnh phòng tập của chủ dự án ngày 29/12/2026, ngay sau khi hạ Baron, cho thấy đồng hồ của bùa còn 1:53 và phần mô tả ghi 120 giây.
- Chiêu nào là đạn bay: phần mô tả trong ảnh, đối chiếu với trang [Projectile](https://wiki.leagueoflegends.com/en-us/Projectile) của League of Legends Wiki.
- Nội tại tăng theo cấp tướng, bổ sung ngày 28/12/2026 cho 62 tướng: mức cấp 1 lấy từ ảnh chụp trong game, mức cấp 15 lấy từ [League of Legends Wiki](https://wiki.leagueoflegends.com/en-us/WR:Wild_Rift), wrpocket.app và thông báo của Riot từ 5.0c tới 7.3i. Chỉ nhận mức cấp 15 khi mức cấp 1 của cùng nguồn khớp với ảnh, hoặc khi thông báo sau đó ghi rõ số mới.
  - Cộng dồn thì ghi ở mức đủ cộng dồn (Irelia, Jax, Vi, Wukong). Kai'Sa ghi mức trung bình của năm đòn, khi mục tiêu đang có từ 0 tới 4 dấu. Teemo và Twitch tính một giây độc cho mỗi đòn đánh. Kayn lấy một nửa mức hồi máu của dạng Darkin.
  - Kog'Maw: 105, thêm 35 mỗi cấp, theo ảnh. Wiki ghi mức cuối là 650 thay vì 630.
  - Wukong: ảnh không ghi giáp tăng theo cấp; mức 18 mỗi cộng dồn ở cấp 15 lấy từ Wiki.
  - Bard mạnh theo số chuông chứ không theo cấp: thêm 12 mỗi 3 chuông. Lá chắn của Blitzcrank bằng 30% năng lượng tối đa.
- Kháng phép từ chiêu của Jax, Leona, Nasus, Kennen, Olaf, Gwen, Jayce từng bị bỏ sót, chỉ ghi giáp; bổ sung ngày 29/12/2026 theo [WildRiftFire](https://www.wildriftfire.com/), đối chiếu Jax, Nasus, Kennen với League of Legends Wiki. Phần cộng thêm khi chiêu cuối của Jax trúng nhiều tướng chưa ghi.
- 168 chiêu có tầm ước lượng và các chỗ có dấu `?` là phán đoán của dự án.
- 86 chiêu không ghi tầm. 71 chiêu chỉ tác động lên chính mình, đòn đánh của mình hoặc bản đồ nên không cần; 15 chiêu còn lại (lướt, dịch chuyển hoặc tỏa quanh mình) thì ảnh và Wiki đều không ghi số.

## Đối chiếu ngoại tuyến

Chạy `node yi-lab/audit-core.mjs` ở gốc kho để đếm dữ kiện, vai trò thiếu tỉ lệ thắng, tầm ước lượng, từ lặp và lựa chọn nằm ngoài bộ trang bị hoặc ngọc gốc. Lựa chọn ngoài bộ gốc vẫn có thể được Lab đưa vào theo tình huống. Thêm `--details` để xem từng tầm và các hàng chỉ số theo bậc cần đọc lại.

Nếu máy có bản lưu `archive/before-strategist-only` tại `64d91ff`, lệnh còn đối chiếu ba nhóm sau mà không tải dữ liệu mới.

- Chỉ số và công thức ghép trong gói 7.3g, áp dụng các thay đổi đã ghi của 7.3h và 7.3i cho chỉ số gốc. Tốc độ đánh dùng hệ số riêng của từng tướng. Số làm tròn ở cấp 15 có thể lệch dưới một đơn vị, riêng tốc độ đánh tới 0,001.
- Giá, chỉ số tĩnh của trang bị, thời gian hồi trực tiếp của phép và ngọc, mốc bản đồ trong ghi chép ảnh của chủ dự án ngày 10–11/12/2026. Một thay đổi giá mới hơn có thể thay số trong ảnh.
- Cột chỉ số theo bậc trích từ ảnh 7.3h. Tách thời gian tích lại một lượt và thời gian khống chế khỏi hồi chiêu. Ghi riêng các dạng biến hình và nhóm chưa so được. Chỉ so hai đầu từng dãy với các số trong nhóm tương ứng. Hai đầu trùng vẫn có thể khác đơn vị hoặc điều kiện. Khác số có thể do cách gộp nhiều lượt trúng, thời gian tích lại khác thời gian hồi, lỗi đọc ảnh hoặc cập nhật sau đó.

`repeatedScales` cảnh báo khi hai đầu của một dãy số cùng xuất hiện ở cả phần gốc và hệ số trong cùng công thức. Cần đọc lại nguồn trước khi sửa. Chẳng hạn, bảng cũ ghi khác giáp và kháng phép của Nidalee, giáp của Ryze, nhưng Core khớp thông báo [7.2b](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2b/) và [7.2c](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-2c/) của Riot. Ảnh Cua Kỳ Cục còn ghi giây 85 trong khi [7.3](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3/) đã đổi sang giây 90.
