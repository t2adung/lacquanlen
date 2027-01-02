# Lạc quan lên! / Stay positive!

Kế hoạch: `PLAN.md`. Quy trình: `docs/WORKFLOW.md`. Làm một mục mỗi lần.

## Lệnh
`npm install`, `npm run dev`, `npm test`, `npm run build`, `npm run shots` (sau khi build: chụp mọi màn, 4 cỡ, 2 ngôn ngữ vào `anh-chup/`; `npm run shots garden` chỉ chụp một màn)

## Cấu trúc
- `src/store.js`: trạng thái, điều hướng bằng hash, lưu localStorage (`lacquan.v2`, tự chuyển từ `lacquan.v1`)
- `src/services/economy.js`: luật hạt giống, hàm thuần. `flowers.js`: luật hoa lên cấp. `ads.js`: nơi duy nhất gọi quảng cáo; chưa nối mạng quảng cáo thật thì không hiện gì. `gardenField.js`: vườn tới 1000 bông
- `src/services/config.js`: nội dung và luật tải từ API `api/config.js`, có bản dự phòng `server/config.json` trong app. Không sửa tay file này; sửa Excel rồi chạy `npm run content`
- `src/services/api.js`: nơi duy nhất gọi database, một project Supabase riêng của app (`docs/specs/3.md`); `social.js`: kết bạn; `usage.js`: `used('mục')` đếm mục được dùng, không bao giờ kèm nội dung. SQL: `supabase/migrations/`, chủ dự án tự chạy trong SQL Editor
- `src/services/stats.js`: nơi duy nhất gọi Google Analytics, chỉ khi có `VITE_GA_ID`; chỉ gửi tên màn
- `src/services/music.js`: nhạc nền màn thở, trình duyệt tự tạo, không có file nhạc
- `src/i18n/vi.js`, `en.js`: mọi câu chữ, mỗi ngôn ngữ một file, luôn đủ cả hai. `src/i18n/index.js`: tải và đổi ngôn ngữ. Màn hình dùng `lang` (đang hiện), không dùng `store.lang` (đã lưu). Số hạt, số bông viết qua `$n()`
- `src/views/`: màn hình. `src/components/`: phần dùng chung

- `api/config.js`: API trên Vercel, nơi đặt web chính thức. `vercel.json`: cấu hình và header
- `docs/design/`: thiết kế đã duyệt. Mở file `.dc.html` để đọc kích thước, màu, chữ, hành vi; `docs/design/anh/` là ảnh chụp. `docs/DEM.md`: cách chạy khi chủ dự án vắng mặt

## Tên gọi
Tên hiện trên màn hình: Gieo điều tốt (`garden`), Gom niềm vui (`jar`), Nhẹ lòng (`let-go`), Chút bất ngờ (`wheel`), Gửi mình (lời nhắn), Một phút bình yên (`breathe`), Khỏe trí (`mind`), Thương mình (`self-care`), Đổi góc nhìn (chưa có màn, ô ghi "Sắp có"). Mã giữ tên cũ. Mọi hoạt động diễn ra trong khu vườn riêng của mỗi người: nút, tiêu đề gọi "vườn của bạn" hoặc "Vườn của {tên}". `docs/design/` còn ghi tên cũ; theo tên ở đây.

## Quy tắc
- Mọi câu chữ mới phải có đủ vi và en trong `src/i18n/`, không viết thẳng trong file `.vue`.
- Không thêm chat, tìm người lạ, hay thu thập email, số điện thoại.
- Nội dung ở "Nhẹ lòng" (tên cũ "Thả nỗi lo") không được lưu hay gửi. Không ghi bất kỳ chữ nào người dùng gõ vào log.
- Không nói app "tốt cho não" hay chữa bệnh. Không giả lập tính năng chưa có.
- Làm theo `docs/design/`. Nội dung web nằm trong khung 1080 px giữa trang, cảnh vườn phủ ngang; slogan nhỏ hơn logo; logo thẳng; mọi màn hoạt động có logo nhỏ (`TopBar` với `logo`): điện thoại ở trên tên, web ở cạnh tên; vòng quay không lộ thử thách trước khi quay.
- Nút tối thiểu 44px (chip gợi ý 32px). Tôn trọng `prefers-reduced-motion`.
- Sửa giao diện xong, xem lại ở 360×640, 390×844, 820×1180, 1440×900, cả hai ngôn ngữ.
- Không nói "xong" khi chưa có kết quả test hoặc ảnh chụp.
