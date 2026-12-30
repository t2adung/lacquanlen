# Chạy qua đêm, chủ dự án vắng mặt

File này thay bước 2 và 6 của `WORKFLOW.md` trong một phiên: không dừng để hỏi. Chủ dự án đã duyệt trước các mục dưới đây. Kết quả giao bằng một pull request để sáng xem.

## Đầu mỗi lần chạy (làm trước mọi việc khác)
Việc này có thể được hẹn giờ chạy lại nhiều lần trong đêm. Mỗi lần là một phiên mới, không nhớ phiên trước, nên mọi trạng thái nằm trên nhánh `claude/dem`.

1. `git fetch origin`. Có `origin/claude/dem` thì chuyển sang nhánh đó, chưa có thì tạo từ `main` rồi push ngay. Có commit mới trên `main` thì gộp `main` vào nhánh này, không làm ngược lại.
2. `docs/BAO-CAO.md` có dòng `TRANG THAI: XONG`: dừng, không làm gì thêm.
3. Commit mới nhất trên nhánh chưa tới 90 phút và là commit `[bat dau]`: phiên khác đang làm. Dừng ngay, không sửa gì.
4. Ngược lại, làm tiếp từ mục đầu tiên chưa đánh dấu xong. Mục có commit `[bat dau]` mà chưa xong là mục bị ngắt giữa chừng: đọc phần đã có rồi làm tiếp.
5. Trước mỗi mục, commit rỗng `[bat dau] <mã>` rồi push. Trong lúc làm mục dài, commit và push phần dở ít nhất mỗi 60 phút với tiêu đề `[bat dau] <mã>, đang làm`. Xong mục thì commit `[xong] <mã>`.

## Cách làm
1. Làm trên nhánh `claude/dem`. Đọc `CLAUDE.md`, `PLAN.md`, `docs/WORKFLOW.md`.
2. Làm từng mục theo thứ tự. Mỗi mục: `spec` → `builder` → `tester` → `reviewer`, tối đa 2 vòng sửa. Mục chỉ sửa vài dòng thì bỏ qua `spec`.
3. Mỗi mục xong khi `npm test`, `npm run build`, `npm run shots` đều đạt và đã mở ảnh ra xem. Commit riêng, đánh dấu trong `PLAN.md`, rồi push nhánh. Push sau từng mục, để hết lượt dùng giữa chừng vẫn không mất gì.
4. Mắc quá 2 vòng: hoàn tác mục đó bằng một commit mới, ghi lý do vào `docs/BAO-CAO.md`, sang mục kế.
5. Gặp điều chưa rõ: chọn cách đơn giản, dễ đổi lại nhất, ghi vào mục "Đã tự quyết" của `docs/BAO-CAO.md`.
6. Xong hết: chạy lại toàn bộ kiểm tra, viết `docs/BAO-CAO.md` với dòng đầu `TRANG THAI: XONG` (đã xong, chưa xong, đã tự quyết, cần chủ dự án làm gì), mở pull request vào `main`. Không gộp.

## Thứ tự việc
| # | Mục | Ghi chú |
|---|---|---|
| 1 | 1.1, 1.2, 1.7 | Lỗi nhỏ. 1.1: đổi tên class `.sky` của màn Thả nỗi lo |
| 2 | 1.10 | Làm trước phần giao diện. Đổi `store` sang `v: 2`: `flowers: { [id]: số bông }`, chuyển dữ liệu `v: 1` sang và có test. Bỏ màn đổi hoa hiếm bằng hạt |
| 3 | 1.13 kèm 1.3, 1.4, 1.5, 1.6 | Dựng theo bảng đối chiếu bên dưới |
| 4 | 1.11 | Bỏ năm sinh, tách tên hiển thị và nickname, màn Chia sẻ khu vườn (Web Share kèm ảnh, không có thì tải ảnh) |
| 5 | 1.12 | Ngôn ngữ |
| 6 | 1.9 | Nội dung Excel đã duyệt và nạp sẵn. Chỉ còn nút đổi thử thách 1 lần miễn phí. Không sửa nội dung trong Excel |
| 7 | 1.8 | Rà tất cả màn |
| 8 | 2.3 | Trang chính sách riêng tư và liên hệ, vi và en, đúng với những gì app thật sự làm. Email liên hệ để `[EMAIL]` |
| 9 | 3.1 – 3.8 | Chỉ viết mã và kiểm thử, không nối máy chủ thật. Xem dưới |

### Mục 9: kết bạn
- Viết `supabase/migrations/*.sql`, có RLS cho mọi bảng, và lớp gọi máy chủ trong `src/services/social.js`.
- Kiểm thử RLS bằng PostgreSQL có sẵn trên máy chạy, giả lập `auth.uid()`: người này không đọc hay sửa được dữ liệu của người kia; tặng hạt trừ đúng một lần kể cả khi bấm hai lần; vượt giới hạn 10 lần mỗi giờ thì bị từ chối ở máy chủ.
- Bật khi có `VITE_SUPABASE_URL` và `VITE_SUPABASE_KEY` (khóa công khai). Không có thì màn Bạn bè giữ dòng "chưa mở", không giả vờ hoạt động.
- Được thêm thư viện `@supabase/supabase-js`. Không thêm thư viện nào khác.

## Đối chiếu thiết kế (`docs/design/`)
| Màn trong app | Điện thoại (vi / en) | Web |
|---|---|---|
| home | Main / EnHome, popup LoiNhan / EnNote | WebNhaXanh |
| garden | DtVuon là bản mới nhất; phần ngắm 40 giây lấy ở KhuVuon / EnGarden | WebVuonXanh |
| ngắm cả vườn | DtNgam | |
| bộ sưu tập | SuuTap, DtHoa, MuoiLoaiHoa | WebSuuTap |
| explore | KhamPha / EnExplore | Khung 1080 px |
| jar, let-go, wheel | HuNiemVui, BongBong, VongQuay / EnJar, EnBubbles, EnWheel | Khung 1080 px |
| friends và thăm vườn | GiaDinh / EnFamily | Khung 1080 px |
| seeds, me, alerts | HatGiong, Toi, ThongBao / EnSeeds, EnMe, EnAlerts | Khung 1080 px |
| đăng ký | DangNhap / EnSignIn | Khung 1080 px |
| chia sẻ | ChiaSe / EnShare | Khung 1080 px |

Tiếng Việt và tiếng Anh là **một** màn hình, chỉ khác chữ. Đừng viết hai file `.vue`.
Đường dẫn ảnh `/_blob/...` trong thiết kế không mở được ở đây. Dùng ảnh trong `src/assets/`: `flowers/f01` đến `f10` theo thứ tự cấp, `garden-phone`, `garden-web`, `jar`, `bubbles-tile`, `wheel-tile`.

## Không được làm
- Đưa lên bản chính thức, gộp vào `main`, tạo tài khoản hay dịch vụ, nhập khóa bí mật.
- Đổi quyết định đã chốt trong `PLAN.md`, tự viết thêm trích dẫn, giả lập tính năng chưa có.
- Giai đoạn 4 (app điện thoại) và 5 (quảng cáo thật).
