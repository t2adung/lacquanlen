# Đưa lên https://lacquanlen.bibeli.net

## Một lần duy nhất
Dự án Vercel đã nối với repo này. Còn tên miền:
1. Trên Vercel, mở project `lacquanlen`, Settings, Domains, thêm `lacquanlen.bibeli.net`.
2. Vercel hiện bản ghi DNS cần thêm. Vào nơi quản lý DNS của `bibeli.net`, thêm bản ghi CNAME, tên `lacquanlen`, trỏ tới đúng địa chỉ Vercel đưa.
3. Đợi Vercel báo tên miền hợp lệ. Chứng chỉ HTTPS được tạo tự động.

## Mỗi lần sau
Gộp pull request vào `main` là bản chính thức tự cập nhật. Mỗi nhánh có link xem thử riêng.

## Kiểm tra
- Mở `/api/config`: phải thấy nội dung JSON.
- Biến môi trường khi cần: `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`, `VITE_ADSENSE_CLIENT`, `VITE_ADSENSE_SLOT`. Chỉ đặt khóa công khai, vì mọi biến `VITE_` đều nằm trong mã gửi tới trình duyệt.

## Bật kết bạn (khi đã sẵn sàng)
Làm đủ mục 10 của `docs/specs/3.md` rồi mới đặt `VITE_SUPABASE_URL` và `VITE_SUPABASE_KEY` (khóa công khai, không phải `service_role`), kèm `VITE_TURNSTILE_KEY`. Nhất là lịch chạy `select app.purge_old();` mỗi ngày: trang riêng tư hứa thời hạn giữ dữ liệu dựa vào lịch này. Thiếu một trong hai biến đầu thì màn Bạn bè giữ dòng "chưa mở". Sau khi đặt, đọc lại trang riêng tư: các đoạn `deviceOn`, `friends`, `captcha`, `eraseOn` sẽ hiện.
Đã có người bật kết bạn rồi thì đừng gỡ hai biến này: khi đó nút xóa chỉ xóa được trên máy, phần trên máy chủ vẫn còn.

## Trước khi mở cho người khác
1. Gửi thử một thư tới `EMAIL` trong `src/services/contact.js`, xem hộp thư có nhận không.
2. Đọc và duyệt trang "Quảng cáo và riêng tư" (`lists.privacy` trong `src/i18n/vi.js`, `en.js`). Đây là mô tả cách app chạy, **chưa có người am hiểu pháp luật xem**. Sửa nội dung thì sửa cả `UPDATED` trong `src/services/contact.js`.
3. Trên Vercel: Web Analytics và Speed Insights phải đang tắt; nếu bật thì đoạn "Khi mở trang" không còn đúng. Xem Vercel ghi log gì, giữ bao lâu.
4. Trước khi bật quảng cáo thật (`VITE_ADSENSE_CLIENT`): viết lại mục quảng cáo.
