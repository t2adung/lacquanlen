# Đưa lên https://lacquanlen.bibeli.net

## Một lần duy nhất
1. Cloudflare, Workers & Pages, Create application, Pages, Import an existing Git repository, chọn repo này.
2. Production branch: `main`. Build command: `npm run build`. Build output directory: `dist`. Bấm Save and Deploy.
3. Vào project vừa tạo, Custom domains, Set up a custom domain, gõ `lacquanlen.bibeli.net`, Continue, xác nhận bản ghi DNS.
   - DNS của bibeli.net nằm ở Cloudflare cùng tài khoản: bản ghi được tạo giúp.
   - DNS nằm nơi khác: tự thêm bản ghi CNAME, tên `lacquanlen`, trỏ tới `<tên-project>.pages.dev`. Phải làm bước Custom domains trước, nếu không khách gặp lỗi 522.

## Mỗi lần sau
Gộp pull request vào `main` là bản chính thức tự cập nhật. Mỗi nhánh có link xem thử riêng.

## Kiểm tra
- Mở `/api/config`: phải thấy nội dung JSON.
- Biến môi trường khi cần: `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`, `VITE_ADSENSE_CLIENT`, `VITE_ADSENSE_SLOT`. Chỉ đặt khóa công khai, vì mọi biến `VITE_` đều nằm trong mã gửi tới trình duyệt.
