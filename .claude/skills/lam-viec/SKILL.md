---
name: lam-viec
description: Làm một mục trong PLAN.md theo đủ quy trình 6 bước, ví dụ /lam-viec 1.1
disable-model-invocation: true
---
Làm mục $ARGUMENTS trong `PLAN.md` theo `docs/WORKFLOW.md`.

1. Gọi agent `spec`. Tóm tắt đặc tả cho tôi rồi **dừng, chờ tôi duyệt**.
2. Tôi duyệt xong: tạo nhánh `viec/<mã>`, gọi agent `builder` với đường dẫn đặc tả.
3. Gọi agent `tester`, sau đó agent `reviewer`.
4. Có mục không đạt hoặc "phải sửa": giao lại cho `builder`, tối đa 2 vòng.
5. Báo cho tôi: đã đổi gì, bằng chứng, điều còn lại. **Dừng, chờ tôi xem thử.** Không tự gộp vào `main`.
