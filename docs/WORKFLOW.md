# Quy trình làm một việc

Mỗi mục trong `PLAN.md` đi qua 6 bước. Không gộp nhiều mục vào một lần.

| Bước | Ai làm | Kết quả |
|---|---|---|
| 1. Đặc tả | agent `spec` | `docs/specs/<mã>.md`: vấn đề, phạm vi, tiêu chí nghiệm thu |
| 2. **Duyệt đặc tả** | **chủ dự án** | Đồng ý hoặc sửa |
| 3. Viết mã | agent `builder`, trên nhánh riêng | Mã và test |
| 4. Kiểm thử | agent `tester` | Bằng chứng: kết quả test, ảnh màn hình |
| 5. Soát mã | agent `reviewer`, chỉ đọc | Danh sách lỗi theo mức độ |
| 6. **Xem bản chạy thử và gộp** | **chủ dự án** | Gộp vào `main`, đánh dấu trong `PLAN.md` |

Bước 4 hoặc 5 thấy lỗi thì quay lại bước 3, tối đa 2 vòng. Vẫn lỗi thì dừng và hỏi chủ dự án.

Việc nhỏ (sửa chữ, đổi một màu) bỏ qua bước 1 và 2.

Chỉ chạy song song khi hai việc không sửa chung file. Giai đoạn 1 gần như luôn sửa chung `src/style.css`, nên làm lần lượt.

Agent không được tự làm: đưa lên bản chính thức, gộp vào `main`, mua dịch vụ, tạo tài khoản, đổi luật hạt giống hay quyết định đã chốt trong `PLAN.md`.
