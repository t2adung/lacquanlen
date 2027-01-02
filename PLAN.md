# Lạc quan lên! / Stay positive! – Kế hoạch

App giải trí nhẹ nhàng, tích cực, toàn cầu, từ 14 tuổi. Làm web trước, sau đó đóng gói thành app Android và iOS từ cùng một mã nguồn.

## Hiện trạng (30/12/2026)

Đã có bản thử chạy được: Vue 3 + Vite + vue-i18n + three.js, 13 màn hình, tiếng Việt và tiếng Anh, vườn hoa 3D, hạt giống, logo động.
Đã kiểm tra: 6 bài test logic đạt; chơi thử tự động đủ luồng ở 390×844, 360×640 và 820×1180. Ở máy tính 1440×900 mới xem 2 màn đầu.
Chưa có: kết bạn thật (chờ đưa SQL lên), quảng cáo thật, app điện thoại, tên miền.

## Quyết định đã chốt

| Việc | Chọn |
|---|---|
| Menu | Chung cho cả app: Trang chủ, Khám phá, Bạn bè, Tôi. Trò mới thêm vào Khám phá |
| Tài khoản | Ẩn danh. Không email, mật khẩu, số điện thoại, năm sinh |
| Tên | Tên hiển thị: được trùng. Nickname: duy nhất, 4–20 ký tự a–z, số, dấu chấm, gạch dưới. Kết bạn bằng nickname |
| Dữ liệu | Nằm trên máy người dùng. Nỗi lo không lưu ở đâu cả. Hũ niềm vui chỉ nằm trên máy |
| Nhật ký (log) | Chỉ ghi lỗi kỹ thuật và số đếm: máy nào (mã ngẫu nhiên) đã dùng mục gì, ngày nào. Cấm ghi chữ người dùng gõ. Xóa sau 30 ngày |
| Chia sẻ | Chỉ ảnh khu vườn, qua bảng chia sẻ của máy. Mặc định ẩn nickname |
| Bạn bè | Hai bên cùng đồng ý, thăm vườn của nhau, không chat, có chặn (chốt lại 31/12/2026: bỏ tặng hạt và báo cáo để chỉ còn 1 bảng) |
| Database | Project Supabase riêng, không dùng chung với bibeli.net; đúng 1 bảng `lacquan.data` (chốt 31/12/2026). Mỗi máy giữ mã bí mật riêng, không dùng Supabase Auth |
| Hoa | Mỗi việc tốt nở 1 bông. 10 bông loài 1 mở loài 2, 20 bông loài 2 mở loài 3, rồi 30, 40… Loài đã mở thì trồng thêm thoải mái, nhưng chỉ bông của cấp hiện tại giúp lên cấp. Hoa không héo, cấp không tụt. Quá 1000 bông thì cất vườn cũ thành ảnh kỷ niệm và mở vườn mới. Thay cho kiểu đổi hoa hiếm bằng hạt |
| Vườn | Hiển thị được tới 1000 bông (`src/services/gardenField.js`, luôn dùng `clear: true`): trời xanh, cây có thân cành lá, cỏ xanh phủ tới chân đồi |
| Web | Nội dung nằm trong khung cố định 1080 px giữa trang; riêng cảnh vườn phủ hết chiều ngang |
| Chống spam | Mỗi 60 phút tối đa 10 bông hoa và 10 lần thả hũ. Phím Enter trong ô nhập không trồng, không thả. Bấm dồn dưới 0,8 giây chỉ tính một lần. Đã có trong mã: `hold()` ở `economy.js` |
| Ngôn ngữ | Mặc định tiếng Việt cho mọi máy (chủ dự án chốt 31/12/2026); link `?lang=en` mở tiếng Anh. Người dùng đổi bằng nút VI/EN, lựa chọn lưu trên máy. Không tự dịch chữ người dùng viết |
| Địa chỉ | https://lacquanlen.bibeli.net |
| Nơi đặt web | Vercel (chốt 31/12/2026) |
| Nội dung | Đã duyệt 30/12/2026. Trích dẫn, hoa, thử thách, luật hạt giống nằm trong `content/noi-dung-duyet.xlsx`; app tải từ API lúc khởi động |
| Thăm vườn | Chỉ bạn bè. Thấy hoa, không thấy việc đã ghi. Chủ vườn tắt được |
| Hạt giống | Lần đầu tặng 10, mỗi ngày +5. Trồng −1, quay −1. Hũ +1 (3 lần/ngày), thử thách +2 (3 lần/ngày), quảng cáo +5 (2 lần/ngày) |
| Luôn miễn phí | Thả nỗi lo, viết vào hũ, ngắm vườn 40 giây |
| Quảng cáo thưởng | Chỉ chạy khi người dùng tự bấm |
| Giao diện | Vườn phủ ngang, logo thẳng có chuyển động, slogan nhỏ hơn logo, vòng quay giấu thử thách |

## Giai đoạn 1: Hoàn thiện bản web

Lỗi đã thấy khi chạy thử:

- [x] 1.1 Ô "Thả nỗi lo" cao bất thường ở Trang chủ và Khám phá, đẩy nút "Vào khu vườn" lệch khỏi ảnh vườn trên điện thoại. Class `.sky` của ô trùng với `.sky` của màn Thả nỗi lo (`min-height: 340px`).
- [x] 1.2 Ngắm vườn 40 giây: bảng nhịp thở nhảy lên đầu trang. `.garden` dùng `space-between`, khi ẩn thanh tiêu đề thì chỉ còn một phần tử.
- [x] 1.3 Màn chào: logo đè lên hoa nên khó đọc.
- [x] 1.4 Màn hình rộng: hoa và cỏ chỉ phủ phần giữa, hai bên trống; slogan đè lên cây.
- [x] 1.5 Máy tính bảng: ô nhập và nút của Hũ niềm vui, Vòng quay bị kéo quá rộng.
- [x] 1.6 Máy 360×640: Hũ, Vòng quay, Thả nỗi lo phải cuộn mới thấy nút chính.
- [x] 1.7 Tiêu đề màn đổi Nickname to hơn các màn khác.
- [x] 1.8 Kiểm tra nốt: mọi màn ở 1440×900, tiếng Anh ở mọi cỡ, độ mượt của vườn trên Android tầm trung, bàn phím ảo che ô nhập. Đã rà bằng Chromium; độ mượt và bàn phím ảo còn chờ thử trên máy thật.

- [x] 1.9 Excel đã duyệt và nạp ngày 30/12/2026 (205 câu, 10 loài hoa, 40 thử thách, 15 luật). Vòng quay đã rút kiểu xáo bài; còn thiếu nút đổi 1 lần miễn phí.
- [x] 1.10 Hoa lên cấp: chọn loài khi trồng, đếm bông theo loài, màn Bộ sưu tập, thay `garden3d.js` bằng `gardenField.js`. Chuyển dữ liệu cũ (`planted`, `rare`) sang cách đếm mới.

- [x] 1.11 Cập nhật mã theo thiết kế mới: bỏ năm sinh, tách tên hiển thị và nickname, thêm màn Chia sẻ khu vườn. Bản web không có máy chủ thì chưa kiểm tra trùng được, nên phải ghi rõ nickname chỉ được giữ khi có mạng ở Giai đoạn 3.

- [x] 1.12 Ngôn ngữ: tách `messages.js` thành `src/i18n/vi.js` và `en.js`, mỗi máy chỉ tải ngôn ngữ đang dùng; ngày và số dùng `Intl`; `?lang=en` trên link mở đúng ngôn ngữ; tiêu đề trang đổi theo ngôn ngữ. Thêm ngôn ngữ mới chỉ cần thêm một file; thiếu câu nào thì hiện tiếng Anh. Test: hai file cùng bộ khóa, không câu nào trống, chữ tiếng Anh không làm tràn nút ở 360 px.
- [x] 1.13 Dựng lại giao diện web và điện thoại theo `docs/design/` (xem bảng đối chiếu trong `docs/DEM.md`).

Bốn hoạt động mới ở Khám phá (1.16 tạm gác theo chủ dự án). BA: `docs/ba/kham-pha-moi.md`, bản vẽ: `docs/design/kham-pha-moi/`, đặc tả: `docs/specs/1.14.md` đến `1.17.md`:

- [x] 1.14 Khám phá thêm ô, một lưới không chia nhóm; Một phút bình yên: thở theo hoa, 3 kiểu, khoảng 1 phút. Có nhạc nền do trình duyệt tự tạo (`src/services/music.js`, không dùng file nhạc), mặc định bật, nút tắt nhớ lựa chọn.
- [x] 1.15 Thương mình: chọn cảm giác, nhận một việc nhỏ, gieo được vào vườn.
- [ ] 1.16 Đổi góc nhìn (**tạm gác**): ô đã hiện ở Khám phá với nhãn "Sắp có", chưa bấm được. Khi làm: xem một chuyện từ 4 góc; chữ người dùng gõ không lưu, không gửi.
- [x] 1.17 Khỏe trí: Tìm cặp hoa, Theo lối hoa, Bông khác lạ; không điểm, không tính giờ.
- [x] 1.17b Hiệu ứng nhỏ khi mở tính năng (cánh hoa, tim, lá bay một lượt; thẻ hiện lần lượt), tắt khi máy bật giảm chuyển động.
- [x] 1.17c Chia sẻ lời nhắn: nút "Cảm ơn nhé" trên thẻ Gửi mình thành "Chia sẻ", ảnh kiểu bưu thiếp (vườn hoa ngẫu nhiên mỗi lần bấm, câu nói, logo). Mẫu C: `docs/design/chia-se-loi-nhan/`.

Xong khi: `npm test` đạt; nút chính luôn thấy được ở 360×640 mà không cuộn.

## Giai đoạn 2: Đưa lên mạng

- [ ] 2.0 API cấu hình: web và `/api/config` cùng nằm trên Vercel (`api/config.js`), đọc `server/config.json`.
- [ ] 2.1 Repo Git, chạy test và build tự động mỗi pull request.
- [ ] 2.2 Vercel: gộp vào `main` là bản chính thức tự cập nhật. Trước khi chạy quảng cáo (Giai đoạn 5), xem lại gói Hobby có cho dùng thương mại không; không thì lên gói Pro.
- [ ] 2.3 Tên miền `lacquanlen.bibeli.net`, trang chính sách riêng tư, trang liên hệ. (Đã xong hai trang riêng tư và liên hệ; còn tên miền.)
- [ ] 2.4 Mời 5–10 người chơi thử, ghi lại chỗ họ bối rối.

Xong khi: người lạ mở link, tự chơi được mà không cần hướng dẫn.

## Giai đoạn 3: Kết bạn (cần máy chủ)

Làm lại ngày 31/12/2026 theo `docs/specs/3.md`: 1 bảng trong project Supabase riêng. Mã và kiểm thử đã xong, **chưa đưa lên database thật**, nên màn Bạn bè vẫn ghi "chưa mở".

- [x] 3.1 SQL: 1 bảng, bật RLS, chỉ vào được qua hàm `lq_*`; mã bí mật thay cho đăng nhập.
- [x] 3.2 Mời, đồng ý, chặn, thăm vườn; nickname duy nhất, lọc từ cấm ở máy chủ, đổi mỗi 30 ngày.
- [x] 3.3 Đếm số người dùng từng mục, không lưu nội dung, không nối với tên.
- [x] 3.4 Xóa tài khoản là xóa sạch trên máy chủ. Trang Riêng tư đã cập nhật.
- [ ] 3.5 Chạy `supabase/migrations/0001_lacquan.sql` trong SQL Editor, đặt hai biến `VITE_SUPABASE_*` trên Vercel, thử bằng hai trình duyệt.

Xong khi: có test chứng minh một tài khoản không đọc hay sửa được dữ liệu của người khác.

## Giai đoạn 4: App điện thoại

- [ ] 4.1 Capacitor: Android trước, iOS sau. Chốt `appId` trước khi lên cửa hàng, vì sau đó không đổi được.
- [ ] 4.2 Thông báo hằng ngày bằng Local Notifications. Android 13 trở lên phải xin quyền.
- [ ] 4.3 Xác thực app thật bằng Play Integrity và App Attest, kiểm tra ở máy chủ.
- [ ] 4.4 Google Play: tài khoản cá nhân mới cần 12 người thử trong 14 ngày.
- [ ] 4.5 Khóa hũ niềm vui bằng vân tay hoặc khuôn mặt, tùy chọn. Mã hóa dữ liệu trên máy.

## Giai đoạn 5: Quảng cáo thật

- [ ] 5.1 Web: AdSense ở footer (`VITE_ADSENSE_CLIENT`, `VITE_ADSENSE_SLOT`). Cần tên miền thật và được duyệt.
- [ ] 5.2 App: AdMob, gán hàm thật cho `showRewarded` trong `src/services/ads.js`.
- [ ] 5.3 Hỏi sự đồng ý về quảng cáo ở châu Âu. Rà lại chính sách tại thời điểm làm.
- [ ] 5.4 Khai báo độ tuổi từ 14 trên cửa hàng, vì app không hỏi năm sinh.

## Giai đoạn 6: Video ngắn cho mạng xã hội

Công cụ chạy trên máy chủ dự án, không nằm trong app.

- [ ] 6.1 Xưởng short: mp3 và phụ đề ra video 15–30 giây. Đặc tả `docs/specs/6.1.md`, **chờ duyệt**.
- [ ] 6.2 Tự đăng: Facebook Page trước; YouTube và TikTok sau khi app được họ kiểm duyệt.

## Chi phí

| Khoản | Mức |
|---|---|
| Google Play | 25 USD, một lần |
| Apple Developer | 99 USD/năm, chỉ khi làm iOS |
| Tên miền | khoảng 10–15 USD/năm (ước tính) |
| Vercel, Supabase | 0 đồng ở gói miễn phí lúc đầu; Vercel có thể phải lên gói trả phí khi chạy quảng cáo |

## Chờ chủ dự án quyết định

1. Bỏ banner ở màn "Thả nỗi lo"? Đề xuất: bỏ, vì người dùng đang viết điều khó chịu.
2. Android trước hay cả hai? Đề xuất: Android trước.
3. Bốn hoạt động mới ở Khám phá: các câu còn mở ở mục 10 của `docs/ba/kham-pha-moi.md`, gồm việc có dùng AI ở Đổi góc nhìn không.
