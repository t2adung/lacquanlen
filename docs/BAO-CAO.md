TRANG THAI: ĐANG LÀM

# Báo cáo chạy khi chủ dự án vắng mặt

## Đã tự quyết
- **1.10:** xem mục 5 của `docs/specs/1.10.md`. Đáng chú ý: khóm cũ được rải theo thứ tự cấp, mỗi hoa hiếm cũ thành 1 bông F07–F10 mà không mở khóa loài.
- **Công cụ:** `npm run shots` chụp 4 trang cùng lúc và tự tìm Chromium có sẵn trên máy chạy.

- **1.13:** xem mục 7 của `docs/specs/1.13.md`. Đáng chú ý: Trang chủ dùng ảnh vườn tĩnh theo thiết kế, cảnh 3D chỉ còn ở Vườn và Ngắm cả vườn.
- **1.13, các màn ngoài vườn:** Trang chủ dùng ảnh ngang cả khi rộng 600–899 px mà thấp, để slogan không đè lên cây.
- **1.11:** xem `docs/specs/1.11.md`. Đáng chú ý: bỏ nút "Chép link" vì đã chốt chỉ chia sẻ ảnh; không hiện "nickname còn trống" vì chưa có máy chủ để kiểm tra; nickname phải bắt đầu bằng chữ.
- **3.1–3.8:** xem `docs/specs/3.md`. Đáng chú ý: ví cũ chuyển lên máy chủ tối đa 10 hạt, phần dư chỉ dùng trên máy đó và không tặng được; ngày tính theo giờ Việt Nam.
- **Điện thoại quay ngang:** ẩn quảng cáo và thu mỏng menu, để còn chỗ cho nội dung.
- **1.12, 1.9, 2.3:** xem `docs/specs/`. Đáng chú ý: `?lang=en` trên link không đổi lựa chọn đã lưu; nút đổi thử thách nằm cạnh nhãn vì thiết kế chưa vẽ.
- **1.8:** dòng "Khu vườn của bạn" có nền trắng mờ ở máy nhỏ để đọc được trên tán cây; thiết kế không có nền này.

## Chưa trọn
- **Phóng riêng chữ lên 200% (1.8):** Trang chủ, Vườn, Bộ sưu tập và menu bị vỡ ở điện thoại. Phóng cả trang 200% thì vẫn tốt.
- **Vườn 1000 bông (1.8):** mỗi khung khoảng 1,3 triệu tam giác, gấp hơn 3 lần vườn 28 bông. Cần đo trên Android tầm trung trước khi quyết định bớt chi tiết hoa ở xa.
- **Tên hiển thị (1.11):** emoji ghép (ví dụ gia đình) bị tách thành emoji rời; đường dẫn lạ như `bit.ly/x` chưa bị chặn.
- **Vườn ở cỡ 1024×768:** 27 trên 28 bông thấy được; các cỡ khác đã đo đều đủ.

## Cần chủ dự án làm
- **Duyệt sửa `CLAUDE.md`:** (1) khóa lưu là `lacquan.v2`, tự chuyển từ `lacquan.v1`; (2) thêm `flowers.js` là luật hoa lên cấp, bỏ nhắc `garden3d.js`; (3) thay dòng `messages.js`, `lists.js` bằng: `src/i18n/vi.js`, `en.js`: mọi câu chữ, mỗi ngôn ngữ một file, luôn đủ cả hai; `src/i18n/index.js`: tải và đổi ngôn ngữ; màn hình dùng `lang` (đang hiện), không dùng `store.lang` (đã lưu); số hạt, số bông viết qua `$n()`.
- **Trả lời 2 câu:** Trang chủ dùng ảnh tĩnh có được không? Có bỏ quảng cáo ở "Thả nỗi lo" không?
- **Thử trên điện thoại thật:** độ mượt của vườn với 28, 300, 1000 bông trên Android tầm trung; bàn phím ảo ở Vườn, Hũ, Thả nỗi lo, Đăng ký, Đổi tên, Sao lưu trên iPhone và Android; Safari và Firefox chưa thử.
- **Câu hỏi về 1.11:** khi có tên miền, có in địa chỉ web lên ảnh chia sẻ không? Nickname bắt buộc bắt đầu bằng chữ có được không?
- **Câu hỏi về kết bạn:** có cần bỏ chặn và hủy kết bạn không? Có tự xóa tài khoản sau 12 tháng không dùng không? Dùng giờ Việt Nam cho cả người dùng nước ngoài có được không?
- **Việc cần làm để bật kết bạn thật:** 7 việc ở mục 10 của `docs/specs/3.md`.
- **Duyệt danh sách từ cấm không dấu cho nickname:** 16 cụm, loại `bad_nick` trong `docs/specs/3.md`. Hệ quả đã biết: tên "Quân Trí" bị chặn vì bỏ dấu trùng với "quản trị".
- **Trang riêng tư và liên hệ (2.3):** điền email và tên người vận hành, duyệt nội dung (chưa có người am hiểu pháp luật xem), quyết định giữ thư người dùng bao lâu.
- **Cloudflare:** kiểm tra Web Analytics và các tính năng tự chèn mã đang tắt; xem log ghi gì, giữ bao lâu.
- **Thử bảng chia sẻ ảnh trên iPhone và Android thật.**
- **Đặt lịch `select app.purge_old();` mỗi ngày trên Supabase trước khi đặt hai biến `VITE_SUPABASE_*`.** Thiếu lịch này thì trang riêng tư nói sai về thời hạn giữ dữ liệu.
- **Khi đã có người bật kết bạn thì đừng gỡ hai biến đó:** nút xóa lúc ấy chỉ xóa trên máy, không xóa trên máy chủ.
- **Duyệt câu chữ mới** của màn Bạn bè, thăm vườn và phần riêng tư khi bật kết bạn trong `src/i18n/vi.js`, `en.js`.
