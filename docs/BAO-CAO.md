TRANG THAI: XONG

# Báo cáo chạy khi chủ dự án vắng mặt

> Phần 3 (kết bạn) đã làm lại ngày 31/12/2026, xem `docs/specs/3.md`. Các mục về kết bạn, CAPTCHA, ví trên máy chủ ở dưới không còn đúng.

Nhánh `claude/dem`, chờ xem trong pull request vào `main`. Chưa gộp, chưa đưa lên bản chính thức, chưa tạo tài khoản dịch vụ nào.

## Đã xong
| Mục | Kết quả |
|---|---|
| 1.1–1.7 | Các lỗi giao diện đã thấy |
| 1.8 | Rà mọi màn bằng Chromium; vào Vườn lần đầu bớt khựng |
| 1.9 | Đổi thử thách 1 lần miễn phí mỗi lượt quay; tải lại trang không mất thử thách |
| 1.10 | 10 loài hoa lên cấp, Bộ sưu tập, vườn tới 1000 bông, tự chuyển dữ liệu cũ |
| 1.11 | Bỏ năm sinh, tách tên và nickname, màn Chia sẻ khu vườn |
| 1.12 | Mỗi ngôn ngữ một file, `?lang=en` trên link |
| 1.13 | Giao diện theo `docs/design/`, thêm màn Ngắm cả vườn |
| 2.3 | Trang riêng tư và trang liên hệ (còn tên miền, email, tên người vận hành) |
| 3.1–3.8 | Kết bạn: mã và test, chưa nối Supabase thật; app vẫn ghi "chưa mở" |

**Kiểm tra cuối:** `npm test`, `npm run build` đạt trên máy này và trên GitHub Actions. `npm run shots` đạt: mọi màn, 4 cỡ, 2 ngôn ngữ. Test máy chủ chạy trên PostgreSQL thật, gồm việc người này không đọc hay sửa được dữ liệu của người kia, và tặng hạt chỉ trừ một lần.

## Cần chủ dự án làm
**Trước khi đưa web lên**
1. Điền email và tên người vận hành trong `src/services/contact.js`. Duyệt nội dung trang riêng tư, nên nhờ người hiểu pháp luật xem.
2. Trên Cloudflare: kiểm tra Web Analytics và các tính năng tự chèn mã đang tắt; xem log ghi gì, giữ bao lâu.
3. Thử trên iPhone và Android thật: độ mượt của vườn (28, 300, 1000 bông), bàn phím ảo ở các ô nhập, bảng chia sẻ ảnh. Safari và Firefox chưa thử.

**Trước khi mở kết bạn**

4. Kết bạn: làm theo mục 5 của `docs/specs/3.md`.
5. Khi đã có người bật kết bạn thì đừng gỡ hai biến đó: nút xóa lúc ấy chỉ xóa trên máy, không xóa trên máy chủ.
6. Duyệt 16 từ cấm không dấu cho nickname (`bad_nick`, mục 4.3 của `docs/specs/3.md`). Tên "Quân Trí" cũng bị chặn, vì bỏ dấu trùng với "quản trị".
7. Duyệt câu chữ mới của màn Bạn bè, thăm vườn và phần riêng tư khi bật kết bạn (`src/i18n/vi.js`, `en.js`).

**Sửa `CLAUDE.md`** (chưa sửa, chờ duyệt)
- Khóa lưu là `lacquan.v2`, tự chuyển từ `lacquan.v1`.
- Thêm `flowers.js` là luật hoa lên cấp; bỏ nhắc `garden3d.js`.
- Thay dòng `messages.js`, `lists.js` bằng: "`src/i18n/vi.js`, `en.js`: mọi câu chữ, mỗi ngôn ngữ một file, luôn đủ cả hai. `src/i18n/index.js`: tải và đổi ngôn ngữ. Màn hình dùng `lang` (đang hiện), không dùng `store.lang` (đã lưu). Số hạt, số bông viết qua `$n()`".

## Câu hỏi
1. Trang chủ dùng ảnh vườn tĩnh như thiết kế có được không? (Đang dùng ảnh tĩnh.)
2. Bỏ quảng cáo ở "Thả nỗi lo"? (Đang giữ.)
3. Khi có tên miền, có in địa chỉ web lên ảnh chia sẻ không? (Đang không in.)
4. Nickname bắt buộc bắt đầu bằng chữ cái có được không? (Đang bắt buộc.)
5. Kết bạn: có cần bỏ chặn và hủy kết bạn không? Có tự xóa tài khoản sau 12 tháng không dùng không? Tính ngày theo giờ Việt Nam cho mọi người có được không?

## Đã tự quyết
Chi tiết ở `docs/specs/`, mỗi mục một file. Đáng chú ý:
- **1.10:** khóm hoa cũ được rải theo thứ tự cấp. Mỗi hoa hiếm cũ thành 1 bông F07–F10, chưa mở khóa loài đó. Vườn đang có sẽ xếp lại chỗ một lần khi lên bản này.
- **1.11:** bỏ nút "Chép link" vì đã chốt chỉ chia sẻ ảnh. App nói rõ nickname chưa được giữ riêng.
- **1.12:** `?lang=en` không đổi lựa chọn đã lưu.
- **1.8, 1.13:** điện thoại quay ngang thì ẩn quảng cáo và thu mỏng menu. Dòng "Khu vườn của bạn" có nền trắng mờ ở máy nhỏ, thiết kế không có nền này.
- **1.9:** nút đổi thử thách nằm cạnh nhãn, vì thiết kế chưa vẽ.
- **3:** ví cũ chuyển lên máy chủ tối đa 10 hạt; phần dư chỉ dùng trên máy đó, không tặng được.
- **Công cụ:** `npm run shots` chụp nhiều trang cùng lúc và tự kiểm bố cục (tràn, nút bị khuất, chữ bị cắt, nút nhỏ).

## Hạn chế đã biết
- Phóng riêng chữ lên 200% làm vỡ Trang chủ, Vườn, Bộ sưu tập và menu trên điện thoại. Phóng cả trang thì vẫn tốt.
- Vườn 1000 bông nặng gấp hơn 3 lần vườn 28 bông. Đo trên máy thật rồi hãy quyết định bớt chi tiết.
- Mở thẳng vào Vườn: hoa hiện chậm hơn trước khoảng nửa giây, đổi lại trang không đứng.
- Ở cỡ 1024×768, vườn 28 bông thấy được 27.
- Emoji ghép trong tên bị tách rời; đường dẫn lạ như `bit.ly/x` chưa bị chặn.
