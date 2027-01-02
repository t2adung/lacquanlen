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
- Biến môi trường khi cần: `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`, `VITE_ADSENSE_CLIENT`, `VITE_ADSENSE_SLOT`, `VITE_GA_ID`. Chỉ đặt khóa công khai, vì mọi biến `VITE_` đều nằm trong mã gửi tới trình duyệt.

## Bật kết bạn (khi đã sẵn sàng)
Làm theo mục 5 của `docs/specs/3.md`: chạy file SQL trong Supabase trước, rồi mới đặt `VITE_SUPABASE_URL` và `VITE_SUPABASE_KEY` (khóa công khai, không phải `service_role`). Thiếu một trong hai biến thì màn Bạn bè giữ dòng "chưa mở" và app không đếm lượt dùng. Sau khi đặt, đọc lại trang riêng tư: các đoạn `deviceOn`, `usage`, `friends`, `serverOn`, `eraseOn` sẽ hiện.
Đã có người bật kết bạn rồi thì đừng gỡ hai biến này: khi đó nút xóa chỉ xóa được trên máy, phần trên máy chủ vẫn còn.

## Bật thống kê Google Analytics
1. Trên analytics.google.com tạo tài sản GA4, thêm luồng dữ liệu Web cho `lacquanlen.bibeli.net`, lấy mã đo lường dạng `G-XXXXXXXXXX`.
2. Trong luồng dữ liệu đó, tắt "Enhanced measurement" (Đo lường nâng cao). App tự báo từng màn; để bật thì mỗi màn có thể bị đếm hai lần.
3. Trên Vercel, đặt `VITE_GA_ID`, chỉ chọn môi trường Production để bản xem thử không lẫn vào số liệu, rồi Redeploy.
4. Mở trang, xem báo cáo Realtime có thấy mình không. Ở châu Âu app không đặt cookie, nên số người đếm được ở đó thấp hơn thực tế.

## Bật quảng cáo Google AdSense
1. Kiểm tra gói Vercel: gói Hobby chỉ cho dùng cá nhân, không thương mại. Đọc Fair Use Guidelines của Vercel trước khi chạy quảng cáo.
2. Trên AdSense, thêm trang `bibeli.net` (AdSense không nhận tên miền phụ làm trang riêng). Xác minh và `ads.txt` phải nằm ở `bibeli.net`, tức ở dự án kia: `https://bibeli.net/ads.txt` có dòng `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`.
3. Đặt `VITE_ADSENSE_CLIENT` (dạng `ca-pub-XXXXXXXXXXXXXXXX`) rồi Redeploy. Lúc này trang chỉ có thẻ xác minh chủ sở hữu, chưa hiện quảng cáo.
4. Được duyệt thì tạo đơn vị quảng cáo hiển thị, kích thước cố định 320×50, đặt số của nó vào `VITE_ADSENSE_SLOT` rồi Redeploy. Google không có quảng cáo hoặc bị chặn thì khung tự ẩn.
5. Để hiện quảng cáo cho người ở châu Âu, Anh, Thụy Sĩ: tạo thông báo xin đồng ý trong AdSense, mục Privacy & messaging.

## Trước khi mở cho người khác
1. Gửi thử một thư tới `EMAIL` trong `src/services/contact.js`, xem hộp thư có nhận không.
2. Đọc và duyệt trang "Quảng cáo và riêng tư" (`lists.privacy` trong `src/i18n/vi.js`, `en.js`). Đây là mô tả cách app chạy, **chưa có người am hiểu pháp luật xem**. Sửa nội dung thì sửa cả `UPDATED` trong `src/services/contact.js`.
3. Trên Vercel: Web Analytics và Speed Insights phải đang tắt; nếu bật thì đoạn "Khi mở trang" không còn đúng. Xem Vercel ghi log gì, giữ bao lâu.
4. Trước khi bật quảng cáo hay thống kê: đọc lại hai đoạn `stats` và `adsOn` trong `lists.privacy`.
