# Wild Rift Native Data Research & Exploration

## Kết quả trên POCO X8 Pro

Đối chiếu tệp theo tên đã tìm đủ **2.057/2.057 ID VFS trong hai chỉ mục APK**, gồm 2.056 ID thiếu ở baseline. Chỉ mục ngoài thiết bị thêm một ID LVDATA và cũng khớp đủ **2.058/2.058 ID**. Đây là độ phủ tham chiếu của các chỉ mục đã kiểm tra. Chưa có giá trị gameplay trích xuất để đối chiếu trong game.

| Vị trí tương đối dưới `files/` | Tệp VFS | Khớp LVDATA trong APK | Khớp LCData trong APK |
| --- | ---: | ---: | ---: |
| `Res/LData` | 1 | 0 | 1 |
| `DynamicDownload/Res/LData` | 1.189 | 588 | 1.189 |
| `DynamicDownload/Res/LVisi` | 1.456 | 1.455 | 588 |

- Cả 588 ID chung giữa hai kho DynamicDownload đều có kích thước khác nhau. Kiểm tra SHA-256 12 cặp theo thứ tự tên cũng cho 12 cặp khác nhau. Tệp duy nhất có trong APK là 1.000.412 byte, bản có cùng tên dưới `files/Res/LData` là 1.009.692 byte. Khi truy vết nguồn, giữ cả vị trí và định danh của nội dung.
- `DynamicDownload/Res/AB` có 21.741 tệp `.bytes` với tên duy nhất. Không có tên trùng basename trong PADSet hoặc trùng ID của VFS APK sau khi đổi hậu tố. Cả 16 mẫu rải đều theo thứ tự tên có chữ ký `FBAU` ở đầu tệp. `DynamicDownload/Res/Hotfix` có một tệp `.bytes` dài 8.960 byte. Khi đọc toàn bộ tệp đó, không thấy dấu mở JSON đầu tệp hay các dấu `FBAU`, `UnityFS`, `HeroData`, `SkillData`, `ItemData`, `SpellData`, `Cooldown` hoặc `Hitbox`.
- Android 16, package `com.riotgames.league.wildriftvn`, `versionName=7.3.0.2813`, `versionCode=7281364`. `VerInfo.bytes` báo phiên bản tài nguyên `7.3.0.0` trong APK và `7.3.103.224` trong kho ngoài. LCData giống từng byte theo SHA-256. LVDATA ngoài giữ đủ 1.455 ID cũ và thêm 1 ID. Quan hệ giữa các phiên bản này và nhãn patch cân bằng công khai chưa được xác minh.
- Embedded Desktop Commander kết nối POCO, Node.js 24.23.0 chạy trên Android, POCO Agent báo `5.2.11-poco` và listener `RUNNING`. Embedded Shell có UID 2000 và đọc được hai kho DynamicDownload. Debian AVF SSH chạy trên aarch64, Python 3.11.2, ADB trong Debian thấy một thiết bị ở trạng thái `device` và xác nhận lại package version. Native ADB báo `false` ở lần kiểm tra đầu. OBB trống trong phạm vi shell quan sát được. Thư mục cache riêng của PixUI bị từ chối truy cập.
- Baseline là `44d3284859f1ae93213c066e2fa377e14e2dda87`. Dùng kết quả CRC và giải nén 3.092 tệp đã có. Lượt này chỉ đọc danh sách ZIP và các mục đích danh, phần đầu của mẫu, chỉ mục nhỏ, kích thước và SHA-256. [Báo cáo JSON từ prototype](poco-7.3.0.2813.json)

## Cấu trúc đã quan sát

| Họ tệp | Bằng chứng trực tiếp | Phần còn mở |
| --- | --- | --- |
| LVDATA / LCData | Danh sách phân tách bằng dấu phẩy. Mỗi mục gồm 32 ký tự hex và hậu tố `.vfs`. LVDATA và LCData trong APK có 1.455 và 1.190 mục duy nhất. | Ý nghĩa của các mục và cách game chọn bản LData hoặc LVisi khi trùng tên. |
| PADSet / filelist | PADSet là JSON ánh xạ 2 pack sang danh sách đường dẫn, tổng 1.478 mục, 1.476 hiện diện trong ZIP. `filelist.bytes` trong APK là văn bản LF với 1.475 dòng duy nhất. Mỗi chỉ mục này trỏ tới đúng 1 ID VFS thuộc hai chỉ mục trên. | Vai trò của từng chỉ mục trong tải tài nguyên sau cài đặt. |
| VFS | 25/25 mẫu POCO và toàn bộ 2.646/2.646 tệp ngoài qua ADB khớp ba số little-endian ở vị trí byte 4, 8, 12. Giá trị ở vị trí 8 bằng giá trị ở vị trí 4 cộng 16 và nằm trong tệp. Giá trị ở vị trí 12 bằng kích thước tệp. | Định dạng bảng nằm sau header, ý nghĩa phần dữ liệu và ánh xạ tới đối tượng gameplay. |
| FBAU | Tệp `c2974fb564afa8a15be5aa6001fb97df.bytes` dài 2.400.689 byte và bắt đầu bằng `FBAU`. Bảy trong tám mẫu `.bytes` ngoài APK có dấu FBAU trong cửa sổ đầu 32 KiB. | Cấu trúc và ánh xạ tên, kiểu và trường bên trong. |
| IFS | `first_source.ifs.res.png` dài 614.843 byte. Không tìm thấy chữ ký PNG, chunk `IHDR` / `IEND`, chữ ký ZIP local header hoặc `UnityFS` trong lần dò trực tiếp. | Định dạng thực và vai trò của tệp. Hậu tố `.png` chưa đủ để chọn parser. |
| Lua | `LUAData.bytes` chứa 22 tên `.res`. Hai tên khớp trực tiếp với các `.res` dưới `files/Res`. Đọc đầu 28 tệp `.res` ở đó cho 22 chữ ký Lua có byte phiên bản `0x53` và byte format `0x01`. | Lua 5.3 upstream dùng format 0, nên bộ đọc chuẩn chưa có bằng chứng tương thích với các mẫu này. Chưa xác định quan hệ 1:1 giữa cả 22 tên và 22 mẫu. |
| IL2CPP metadata | Bản ở `files/il2cpp/Metadata/` và bản trong APK khớp SHA-256, dài 60.485.176 byte. Bốn byte đầu là `FMN!`. Word little-endian kế tiếp có giá trị 31. | Chữ ký chuẩn mà Cpp2IL yêu cầu là `0xFAB11BAF`. Giá trị 31 ở word kế tiếp chưa đủ để xác nhận layout metadata chuẩn. |

Toàn bộ 2.646 tệp VFS có giá trị ở byte 4 chia 16 dư 4. Hai byte thấp của word đầu là `0x0301` ở 1.190 tệp LData và `0x0201` ở 1.456 tệp LVisi. Các quan hệ này được quan sát trên phiên bản hiện tại.

Trong 8 mẫu VFS mỗi kho DynamicDownload và 8 mẫu `.bytes` dưới `files/Res`, không tìm thấy `HeroData`, `SkillData`, `ItemData`, `SpellData`, `Cooldown`, `Hitbox`, `Scaling` hay `Vayne` ở dạng ASCII hoặc UTF-16LE trong tối đa 32 KiB đầu của mỗi tệp. Với 14 mẫu VFS có offset nằm đủ trong phần đã đọc, không thấy chữ ký UnityFS, PNG, Lua hoặc FBAU tại đúng offset. Cách biểu diễn dữ liệu bên trong còn chưa xác định.

Lượt dò chuỗi toàn tệp qua Embedded Shell hết thời gian ở DynamicDownload/LData. Lượt kiểm tra tiếp theo qua ADB đã đọc tối đa 4 KiB đầu của từng tệp trong cả hai kho VFS tải bổ sung (1.189 + 1.456). Không có mẫu nào khớp `HeroData`, `SkillData`, `ItemData`, `SpellData`, `RuneData`, `MonsterData`, `MinionData`, `TurretData`, `Cooldown` hoặc `Hitbox` ở dạng ASCII hay UTF-16LE trong phạm vi đó.

## Tài liệu và công cụ công khai

- Tài liệu Unity và UnityPy mô tả chữ ký và cấu trúc AssetBundle chuẩn. Đây là đối chiếu khi đã phát hiện một bundle hợp lệ. [UnityDataTools](https://github.com/Unity-Technologies/UnityDataTools/blob/main/Documentation/assetbundle-format.md) · [UnityPy](https://github.com/K0lb3/UnityPy/blob/master/UnityPy/files/BundleFile.py)
- Mã nguồn Lua 5.3 kiểm tra chữ ký, phiên bản, format và ABI trước khi nạp chunk. LibCpp2IL kiểm tra magic và các bảng offset trước khi đọc metadata chuẩn. [Lua 5.3 lundump.c](https://www.lua.org/source/5.3/lundump.c.html) · [Lua 5.3 lundump.h](https://www.lua.org/source/5.3/lundump.h.html) · [Cpp2IL](https://github.com/SamboyCoding/Cpp2IL/blob/development/LibCpp2IL/Metadata/Il2CppMetadata.cs)
- WildRiftAssetRebuilder là dấu vết nghiên cứu từ năm 2020. Chưa có bằng chứng tương thích với build này. CommunityDragon và LeagueToolkit mô tả League PC và là tham chiếu cho cách lưu provenance, schema và fixture. [WildRiftAssetRebuilder](https://github.com/SkinSpotlights/WildRiftAssetRebuilder) · [CommunityDragon Docs](https://github.com/CommunityDragon/Docs) · [LeagueToolkit](https://github.com/LeagueToolkit/league-toolkit)

## Chạy lại và tích hợp

Chạy từ Android Node trong phiên Embedded Desktop Commander đã kết nối của POCO. Script dùng biến môi trường `POCO_TERMINAL` hoặc `NOVA_TERMINAL` sẵn có. Nếu thiếu một kho đã biết hoặc không đọc được nguồn, script báo lỗi để phân biệt với kho rỗng. Chạy fixture độc lập trên bất kỳ máy nào có Node.

```sh
node inspect.cjs > native-report.json
node --test inspect.test.cjs
```

Từ Debian AVF với thiết bị đã kết nối ADB, chạy `python3 check-vfs-adb.py` để kiểm tra 16 byte đầu và kích thước của từng bản VFS trong ba kho. Lượt kiểm tra toàn bộ qua Debian hoàn tất trong khoảng 81 giây.

Prototype xuất phiên bản, SHA-256 của các chỉ mục, độ phủ và quan sát header. Chỉ có tên kho tương đối và số liệu tổng hợp trong báo cáo. Thuộc tính `gameplay.records` hiện rỗng. Chưa có giá trị tướng, kỹ năng, trang bị, ngọc, phép, bản đồ, quái, lính, trụ, sát thương, scaling, cooldown, range, hitbox hoặc timing đã xác minh.

Khi có trường trích xuất được, bản ghi ứng viên của Core cần định danh đối tượng, trường, giá trị và đơn vị, đường dẫn tài nguyên, offset hoặc đường dẫn trường, SHA-256 nội dung, package, phiên bản client, phiên bản tài nguyên, khu vực, điều kiện và chế độ. Đối chiếu riêng với tooltip và phép đo thực tế. Ví dụ, chọn một rank của Silver Bolts của Vayne, ghi max HP mục tiêu và các điều kiện ảnh hưởng, đo sát thương riêng ở lần kích hoạt thứ ba, chuyển thành tỷ lệ cùng đơn vị, rồi so sánh với trường ứng viên và patch note. Chỉ dùng patch note 7.3g làm đối chiếu định lượng khi đã xác nhận bản cân bằng của client. Dùng hàng đợi xác minh hiện có của Core cho các trường cần đo và áp dụng quy trình review nguồn trước khi xuất snapshot cho Lab hoặc Strategist. [Riot 7.3g](https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-7-3g) · [Hàng đợi xác minh](../../evidence/verification_queue.json) · [Chính sách nguồn Core](../../sources/use_policy.json) · [Hợp đồng snapshot](../../integration/snapshot_contract.json)
