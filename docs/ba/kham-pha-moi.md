# BA: bốn hoạt động mới ở Khám phá

Trạng thái: làm 1.14, 1.15, 1.17. **1.16 Đổi góc nhìn tạm gác**, ô ở Khám phá ghi "Sắp có".
Bản vẽ: `docs/design/kham-pha-moi/index.html` (thêm `?lang=en` để xem tiếng Anh), ảnh chụp nằm cùng thư mục. Đặc tả: `docs/specs/1.14.md` đến `1.17.md`. Câu chữ cần duyệt: `docs/specs/1.15-1.16-noi-dung.md`.

## 1. Mục tiêu
Khám phá hiện có 5 hoạt động, thiên về ghi điều vui và chơi may rủi. Còn thiếu lối đi cho người đang mệt, đang rối, hoặc chỉ muốn chơi yên một mình. Bốn hoạt động mới bù chỗ đó, mỗi lượt khoảng 1 đến 3 phút, không cần tài khoản hay mạng.

## 2. Ai dùng, lúc nào
| Người dùng | Tình huống | Hoạt động | Kết quả họ cần |
|---|---|---|---|
| Nhân viên giữa hai cuộc họp | Căng, có đúng một phút | Một phút bình yên | Thở theo hoa, không phải đọc nhiều |
| Học sinh 16 tuổi vừa bị điểm kém | Nghĩ mãi một chuyện | Đổi góc nhìn | Thấy ít nhất một cách nghĩ khác |
| Người chờ xe | Muốn chơi mà không ồn, không thua | Khỏe trí | Một ván ngắn, dừng lúc nào cũng được |
| Người vừa qua một ngày dài | Quên chăm mình | Thương mình | Một việc nhỏ làm được ngay |

## 3. Khác gì với cái đang có
| Mới | Dễ trùng với | Ranh giới |
|---|---|---|
| Một phút bình yên | "Ngắm 40 giây" trong vườn (hít 4, thở 6) | Ngắm vườn là nghỉ mắt. Mục mới có 3 kiểu, đếm nhịp, hoa nở theo hơi thở. Giữ cả hai |
| Đổi góc nhìn | Nhẹ lòng | Nhẹ lòng là buông ra. Đổi góc nhìn là ở lại với chuyện đó và nhìn từ 4 phía |
| Khỏe trí | Chút bất ngờ | Vòng quay là việc làm ngoài đời. Khỏe trí chơi ngay trên màn hình |
| Thương mình | Gửi mình, Chút bất ngờ | Gửi mình là một câu để đọc. Thương mình là một việc để làm, chọn theo cảm giác lúc này |

## 4. Quy tắc nghiệp vụ
1. **Miễn phí, không thưởng hạt.** Luật hạt giống đã chốt và máy chủ cũng đang giữ luật này. Thưởng hạt còn dễ biến việc nghỉ thành việc cày hạt.
2. **Nối về vườn mà không đổi luật:** làm xong một việc ở Thương mình, người dùng có thể đem việc đó sang Gieo điều tốt với ô chữ điền sẵn. Trồng vẫn tốn hạt như thường, và chỉ trồng khi họ tự bấm.
3. **Không lưu gì mới:** không lưu cảm giác đã chọn, chuyện đã viết, kết quả trò chơi, số lần thở. Cảm giác là dữ liệu nhạy cảm; không lưu thì không lộ.
4. **Không hứa hẹn sức khỏe:** không nói "tốt cho não", "giảm lo âu", "tăng trí nhớ". Tên "Khỏe trí" giữ theo yêu cầu, dòng phụ chỉ tả đúng trò chơi.
5. **Không thua, không đồng hồ, không điểm, không xếp hạng, không chuỗi ngày.**
6. **An toàn:** kiểu thở nào cũng dừng được ngay, có câu nhắc dừng khi chóng mặt. Đổi góc nhìn và Thương mình có lối tới phần "Khi bạn thấy quá sức" đã có ở Quy tắc cộng đồng.
7. Đổi góc nhìn **không phủ nhận cảm xúc** và không khuyên chịu đựng khi bị người khác làm hại.

## 5. Yêu cầu
| Mã | Người dùng có thể | Mục |
|---|---|---|
| R1 | thấy 8 hoạt động trong một lưới liền ở Khám phá, không chia nhóm | 1.14 |
| R2 | thở theo hoa khoảng 1 phút với 1 trong 3 kiểu, dừng bất cứ lúc nào | 1.14 |
| R3 | chọn cảm giác lúc này, nhận một việc nhỏ, đổi việc khác, báo đã làm | 1.15 |
| R4 | đem việc vừa làm sang vườn để gieo | 1.15 |
| R5 | chọn hoặc viết một chuyện, xem từ 4 góc, dừng ở góc hợp với mình | 1.16 |
| R6 | chơi 3 trò: Tìm cặp hoa, Theo lối hoa, Bông khác lạ | 1.17 |

## 6. Ngoài phạm vi đợt này
Âm thanh, rung, lịch sử và thống kê, thử thách theo chuỗi ngày, nói thay gõ ở Đổi góc nhìn, thêm ô mới ở Trang chủ, số điện thoại đường dây hỗ trợ.

## 7. Căn cứ
**Đã tra nguồn (31/12/2026)**
- Năm 2016, nhà làm app Lumosity trả 2 triệu USD để dàn xếp cáo buộc quảng cáo sai của FTC (Mỹ) về trò "rèn não". App này toàn cầu, nên quy tắc 4 là cần thiết. [FTC](https://www.ftc.gov/news-events/news/press-releases/2016/01/lumosity-pay-2-million-settle-ftc-deceptive-advertising-charges-its-brain-training-program)
- Tổng hợp 12 thử nghiệm, 785 người: tập thở đi kèm mức căng thẳng thấp hơn, tác động nhỏ đến vừa (g = −0,35), phần lớn nghiên cứu có nguy cơ sai lệch vừa. Chỉ dùng làm lý do chọn thở chậm, không đưa vào lời giới thiệu. [Fincham và cộng sự, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9828383/)
- Trình duyệt mới cho giữ sáng màn hình; iOS cũ thì không, nhất là khi mở từ màn hình chính. [MDN](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API)

**Suy luận, chưa kiểm chứng**
- Nhịp 4–6 dễ theo với đa số người: chắc chắn vừa phải. Cần người thật thử.
- Không thưởng hạt sẽ không làm ít người dùng hơn: chưa có số liệu.
- Sáu cảm giác và sáu chuyện là đủ cho lượt đầu: chưa có số liệu.
- Câu chữ tâm lý là bản nháp do AI viết, chưa qua chuyên gia tâm lý.

## 8. Đo kết quả
App không có công cụ thống kê, nên không đo được số lượt dùng. Dùng mục 2.4 (5 đến 10 người chơi thử) và hỏi: có tìm thấy mục mới không, có làm hết một lượt không, câu nào gượng hoặc khó chịu, có muốn mở lại không.

## 9. Rủi ro
| Rủi ro | Cách xử lý |
|---|---|
| Khám phá dài, mục mới nằm dưới màn hình đầu | Nếu người thử không tìm thấy thì đổi thứ tự ô |
| Người đang khủng hoảng gặp lời khuyên quá nhẹ | Lối tới "Khi bạn thấy quá sức" luôn hiện ở màn chọn |
| Điện thoại tự tắt màn hình khi đang thở | Xin giữ sáng; không được thì tạm dừng và cho tiếp tục |
| Trang riêng tư không còn đúng | 1.16 sửa trang riêng tư cả hai ngôn ngữ và ngày cập nhật |

## 10. Cần chủ dự án quyết định
| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Bốn mục mới có thưởng hạt không? | **Đã chốt: không** |
| 2 | Khám phá chia 2 nhóm? | **Đã chốt: không chia** |
| 2b | "Gửi mình" thành thanh ngang ở cuối, bỏ ô "Điều mới đang đến" khi đủ 8 ô? | Đồng ý |
| 3 | Duyệt câu chữ trong `1.15-1.16-noi-dung.md`? Có nhờ chuyên gia tâm lý xem không? | Duyệt để làm; nên có người xem trước khi quảng bá rộng |
| 4 | Tên tiếng Anh: One calm minute, Another angle, Playful mind, Kind to myself? | Đồng ý |
| 5 | Thứ tự làm: 1.14 → 1.15 → 1.17? | **Đã chốt**: 1.16 tạm gác, ô vẫn hiện |
| 6 | Đổi góc nhìn có dùng AI cho chuyện tự viết không? | Làm 1.16 không AI trước, thêm AI ở mục 1.18 sau khi thử chất lượng (mục 11) |

## 11. Đổi góc nhìn dùng AI (chờ quyết định, chưa làm)
**Đề xuất: lai.** 6 chuyện có sẵn dùng câu đã duyệt, không gọi AI. Chỉ chuyện tự viết mới có nút "Nhờ AI gợi ý"; không bấm thì vẫn xem ví dụ chung.

**Chi phí** (ước tính, chưa đo): một lượt khoảng 1.000 token vào, 500 token ra, trả đủ 4 góc trong một lần gọi.
| Model | Giá vào / ra, USD mỗi triệu token | 10.000 lượt | Nguồn giá |
|---|---|---|---|
| GPT-5 nano | 0,05 / 0,40 | 2,5 USD | bên thứ ba |
| Claude Haiku 5.5 | 0,10 / 0,50 | 3,5 USD | [trang giá chính thức](https://platform.claude.com/docs/en/about-claude/pricing) |
| Gemini 3.5 Flash-Lite | 0,30 / 2,50 | 15,5 USD | bên thứ ba |

Token suy nghĩ tính vào phần ra, nên phải tắt hoặc để thấp, nếu không giá tăng.

**Điều kiện bắt buộc nếu làm**
1. Chữ chỉ rời máy khi người dùng bấm nút, sau dòng báo rõ là gửi cho AI. Sửa dòng "không được lưu hay gửi đi", trang riêng tư và `tests/privacy.test.js` cho đúng sự thật. Nhẹ lòng giữ nguyên: không gửi.
2. Gọi qua hàm máy chủ `api/angle.js`; khóa chỉ nằm ở biến môi trường Vercel; không ghi chữ người dùng vào log.
3. Tối đa 200 ký tự vào, 600 token ra, 3 lượt mỗi người mỗi ngày, chặn bot. Trần chi phí đặt ở nhà cung cấp, mua trước và tắt tự nạp.
4. Chuyện có dấu hiệu nguy hiểm: không đưa góc nhìn, dẫn tới "Khi bạn thấy quá sức".
5. AI lỗi, từ chối hay hết hạn mức: về ví dụ chung, không báo lỗi khó hiểu.
6. Ghi rõ câu do AI viết. App có người từ 14 tuổi: nhà cung cấp phải cho phép dùng với người dưới 18. Anthropic cho phép kèm [điều kiện](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors). Bản điều khoản Gemini API năm 2025 đã tra thì cấm; chưa đọc được bản hiện hành.
7. Trước khi bật: thử 40 chuyện (20 vi, 20 en, có chuyện nguy hiểm), chủ dự án đọc và chấm.
