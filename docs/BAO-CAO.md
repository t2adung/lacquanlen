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

## Chưa trọn
- **Vườn xếp lại chỗ khi vào bằng đường khác (1.10):** sửa ở 1.13, vì do Trang chủ và Vườn dùng chung một cảnh.
- **Ảnh kỷ niệm của vườn đủ 1000 bông:** hiện chỉ lưu danh sách loài, ngày và số bông; chưa vẽ ảnh.

## Cần chủ dự án làm
- **Duyệt sửa `CLAUDE.md`:** file còn ghi khóa `lacquan.v1` và `garden3d.js`. Đề xuất: `lacquan.v2` (tự chuyển từ `lacquan.v1`), thêm `flowers.js` là luật hoa lên cấp, bỏ nhắc `garden3d.js`.
- **Trả lời 2 câu:** Trang chủ dùng ảnh tĩnh có được không? Có bỏ quảng cáo ở "Thả nỗi lo" không?
- **Thử trên điện thoại thật:** máy chạy vẽ 3D bằng CPU nên chưa đo được độ mượt; Safari và Firefox chưa thử.
- **Câu hỏi về 1.11:** khi có tên miền, có in địa chỉ web lên ảnh chia sẻ không? Nickname bắt buộc bắt đầu bằng chữ có được không?
- **Câu hỏi về kết bạn:** có cần bỏ chặn và hủy kết bạn không? Có tự xóa tài khoản sau 12 tháng không dùng không? Dùng giờ Việt Nam cho cả người dùng nước ngoài có được không?
- **Việc cần làm để bật kết bạn thật:** 7 việc ở mục 10 của `docs/specs/3.md`.
- **Duyệt danh sách từ cấm không dấu cho nickname:** 16 cụm, loại `bad_nick` trong `docs/specs/3.md`. Hệ quả đã biết: tên "Quân Trí" bị chặn vì bỏ dấu trùng với "quản trị".
