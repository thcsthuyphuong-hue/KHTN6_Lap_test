# Phòng học đa năng KHTN 6

© 2026 Bản quyền thuộc nhóm tác giả Trương Khôi Nguyên & Hồ Đức Thắng.
Phê duyệt nội dung: NGƯT. ThS. Lê Thanh Sơn (Vật lí), NGƯT. ThS. Nguyễn Thị Ánh Hà (Vật lí), ThS. Nguyễn Văn Cần (Vật lí), ThS. Huỳnh Thị Thanh Hương (Sinh học), ThS. Phạm Văn Giáp (Sinh học), Cử nhân Nguyễn Thịnh (Sinh học), ThS. Trần Thị Diệm Thùy (Hóa học).
Phê duyệt ngôn ngữ: ThS. Dương Thị Thu Hằng (Tiếng Anh), ThS. Nguyễn Văn Cần (Tiếng Pháp).
Trường THCS Thanh Thủy – Thành phố Huế

Phần mềm gồm nhiều file nhỏ, file nào cũng mở và sửa được trực tiếp trên GitHub
(bấm vào file → biểu tượng ✏️ **Edit this file** → sửa → **Commit changes**).
Sau 1–2 phút, trang GitHub Pages tự cập nhật.

## Cấu trúc thư mục

| File / thư mục | Nội dung | Có nên sửa? |
|---|---|---|
| `index.html` | Trang chủ: khung giao diện, nạp các file khác | Ít khi |
| `js/cau-hinh.js` | **Cấu hình**: Firebase, thời gian làm bài, số giây được rời màn hình, địa chỉ web | ✅ Quản trị sửa |
| `js/danh-sach-chuong.js` | **Danh sách chương** hiển thị trên trang chủ | ✅ Khi thêm chương |
| `js/tro-choi.js` | Trò chơi ô chữ (dữ liệu ô chữ nằm cuối mỗi `chuongN/du-lieu.js`, mục `OCHU[N]`) | Người lập trình |
| `js/huong-dan.js` | Nội dung **hướng dẫn** hiện ở đầu mỗi thẻ trong 🔐 Quản trị | ✅ |
| `chuong1/du-lieu.js` … | Tên bài, hình minh hoạ, **ngân hàng câu hỏi** (kiểm tra + luyện tập) của từng chương | ✅ Giáo viên sửa |
| `chuong1/bai5.html` … | **Phòng thí nghiệm ảo** của từng bài (mỗi bài một file) | ✅ |
| `css/app.css` | Màu sắc, kiểu chữ | Khi cần |
| `js/thu-vien.js`, `js/tim-kiem.js`, `js/de-giao-vien.js`, `js/lop-tuong-tac.js`, `js/thanh-pho.js`, `js/ung-dung.js` | Mã chương trình | Người lập trình |
| `lib/` | Bộ đọc PDF (pdf.js) | Không sửa |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | Cài app "Chấm thẻ" trên điện thoại | Không sửa |
| `firestore.rules` | Luật bảo mật dán vào Firebase → Firestore → Rules | Khi đổi email quản trị |

## Thêm một chương mới (ví dụ Chương 4)

1. Trên GitHub: **Add file → Create new file**, gõ tên `chuong4/du-lieu.js`.
   Sao chép nội dung `chuong3/du-lieu.js` vào rồi sửa: `so: 4`, `thuMuc: 'chuong4'`, tên chương, danh sách bài
   (`id: 'B16'`, `lab: 'bai16.html'` …) và ngân hàng câu hỏi `BANKS.B16 = { mc: […], tf: […], sa: […] }`.
2. Tải lên các file thí nghiệm `chuong4/bai16.html`, `chuong4/bai17.html` … (mỗi bài một file HTML độc lập).
3. Mở `js/danh-sach-chuong.js`, thêm dòng `'chuong4',` vào danh sách → Commit.
4. Mở `index.html`, đổi số trong dòng `var V = '?v=…'` (ví dụ thêm ngày hôm nay) để máy học sinh tải bản mới.

Mỗi chương có sẵn bài **Kiểm tra tổng hợp chương** (trộn câu từ các bài trong chương, đủ 3 phần theo CV 7991).

## Quy ước ngân hàng câu hỏi (trong `chuongN/du-lieu.js`)

- Mỗi đoạn chữ viết 3 ngôn ngữ: `L('tiếng Việt', 'English', 'Français')`.
- **Phần I – nhiều lựa chọn** (`mc`): phương án **đầu tiên** là đáp án đúng; phần mềm tự xáo trộn khi thi.
- **Phần II – đúng/sai** (`tf`): `ctx` là câu dẫn; `s` gồm 4 ý `[L(mệnh đề), true/false, 'B'|'H'|'V', L(giải thích)]`.
- **Phần III – trả lời ngắn** (`sa`): `type: 'num'` (một số) hoặc `'set'` (dãy số tăng dần); `a` tối đa 4 kí tự.
- **Luyện tập** (chỉ hiện ở chế độ Luyện tập): `mt` ghép đôi · `fl` điền khuyết (`___` là chỗ trống, nhiều cách viết đúng cách nhau bằng `|`; thêm `bank` để cho sẵn danh sách từ) · `ms` nhiều đáp án đúng · `od` sắp xếp thứ tự (viết các mục theo đúng thứ tự) · `cl` phân loại · `hs` chỉ ra trên hình (`pts` toạ độ các điểm chạm, `a` điểm đúng) · `ds` tình huống/dữ liệu (`ctx` đoạn thông tin hoặc bảng, `sub` các câu hỏi, phương án đầu tiên đúng).
- **Ô chữ**: `OCHU[N] = { tuKhoa, goiY, hang: [[đáp án, gợi ý], …] }` – đáp án IN HOA, không dấu, viết liền; hàng thứ i chứa chữ cái thứ i của từ khoá.
- `lv`: mức độ `B` (Biết), `H` (Hiểu), `V` (Vận dụng). `img: { k: 'tên_hình' }` để gắn hình; thêm `video: true` cho hình động.

## Mở thử trên máy tính

Nháy đúp `index.html` là chạy (không cần mạng, trừ chế độ thành phố cần Firebase).
