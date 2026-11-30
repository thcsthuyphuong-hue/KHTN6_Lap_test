/* =====================================================================
   HƯỚNG DẪN CHO TỪNG CHỨC NĂNG (hiện ở đầu mỗi thẻ trong 🔐 Quản trị)
   Sửa nội dung trực tiếp trên GitHub: mỗi mục là một danh sách bước.
   ===================================================================== */
const HD = {
  res: { t: 'Kết quả – lọc, tìm kiếm, xuất Excel', b: [
    '<b>Lọc theo đề / chế độ / lớp / trường</b>: chọn ở các ô phía trên. Ô có nhiều lựa chọn (ví dụ trường) cho phép <b>gõ vài chữ để tìm</b>, không cần dấu: gõ <i>thcs thanh</i> sẽ hiện THCS Thanh Thủy, THCS Thủy Thanh…',
    '<b>Tìm học sinh</b>: gõ họ tên, số báo danh, lớp hoặc tên đề vào ô 🔎 – bảng lọc ngay khi gõ.',
    '<b>Lọc theo thời gian nộp</b>: chọn <b>Từ ngày</b> và/hoặc <b>Đến ngày</b>. Để trống là không giới hạn.',
    '<b>Lọc theo điểm</b> (thang 10): nhập <b>Điểm từ</b> … <b>đến</b> … Ví dụ 0 đến 4,9 để tìm học sinh chưa đạt.',
    '<b>Sắp xếp</b>: theo thời gian nộp, điểm cao → thấp, lớp, tên…',
    '<b>Xuất Excel</b>: bấm <b>⬇ Excel</b> – file chỉ gồm các bài <b>đang hiện</b> sau khi lọc, đúng thứ tự đang sắp xếp. Mở bằng Excel hoặc Google Sheets.',
    '<b>Xem bài làm</b>: bấm 👁 ở cuối dòng để xem từng câu, đáp án học sinh chọn và đáp án đúng.',
    '<b>Xoá</b>: tích ô đầu dòng rồi bấm 🗑 Xoá đã chọn (cần xác nhận lại mật khẩu).'] },
  exam: { t: 'Đề của trường – đăng đề, mở/đóng đề, phát đề', b: [
    'Bấm <b>⬇ Tải mẫu đề</b> nếu muốn soạn đề theo mẫu. Nếu đã có đề sẵn, không cần sửa theo mẫu.',
    'Bấm <b>⬆ Đăng đề mới (Word / PDF)</b> → chọn file. Phần mềm <b>tự chuẩn hoá</b>: tách câu, tách phương án A–D, xếp vào Phần I (nhiều lựa chọn), Phần II (đúng/sai), Phần III (trả lời ngắn).',
    'Phần mềm nhận đáp án từ: dòng <b>"Đáp án: B"</b>; phương án <b>gạch chân, tô đỏ, tô nền vàng</b> hoặc in đậm riêng chữ cái; <b>bảng đáp án cuối đề</b> (Câu 1 2 3… / Đáp án A C B…; đúng/sai dạng Đ S S Đ; trả lời ngắn dạng số).',
    'Xem lại bảng <b>Kết quả chuẩn hoá</b>: câu nào thiếu đáp án được tô đỏ – chọn đáp án ngay trong bảng rồi bấm <b>Lưu đề</b>.',
    'Điền khối/lớp, môn, ngày, thời gian, phần tiếng Anh (nếu có) → Lưu. Đề xuất hiện cho học sinh của trường.',
    'Cột <b>Mở cho HS</b>: bỏ tích để tạm đóng đề. 🔗 tạo link + mã QR gửi học sinh; ⬇ tải đề ra Word; 🗑 xoá đề (kết quả đã nộp vẫn giữ).',
    'Ô 🔎 phía trên bảng giúp tìm nhanh đề theo tên, môn, lớp, giáo viên.'] },
  ros: { t: 'Danh sách học sinh', b: [
    'Bấm <b>⬇ File mẫu</b> → điền các cột STT, Họ và tên, Số báo danh, Lớp, Trường (mỗi học sinh một dòng).',
    'Bấm <b>⬆ Tải danh sách lên</b> (Excel .xlsx hoặc .csv). Danh sách mới <b>thay toàn bộ</b> danh sách cũ của trường.',
    'Khi làm bài, học sinh chọn trường rồi gõ vài chữ của họ tên, chọn đúng tên mình – số báo danh, lớp tự điền.',
    'Thứ tự trong danh sách cũng là số thẻ A–B–C–D của học sinh ở mục Lớp học tương tác: đổi danh sách thì in lại thẻ.'] },
  live: { t: 'Lớp học tương tác – chấm bằng thẻ A–B–C–D', b: [
    '<b>In thẻ</b> (một lần): chọn lớp → chọn số thẻ/trang → <b>🖨 In thẻ theo danh sách</b>. Thẻ số k là học sinh thứ k trong danh sách. Có thể in thẻ trống.',
    '<b>Cài app Chấm thẻ</b> trên điện thoại giáo viên: quét mã QR ở đầu trang → mở → <b>Thêm vào Màn hình chính</b> → đăng nhập bằng tài khoản giáo viên.',
    '<b>Tạo phiên</b>: đặt tên, chọn lớp, nguồn câu hỏi (ngân hàng đề để trình chiếu, hoặc đề giấy – nhập dãy đáp án), số câu → <b>Tạo phiên</b>.',
    'Trên máy chiếu bấm <b>🖥 Trình chiếu</b>: câu hỏi hiện lên; học sinh xoay thẻ để chữ cái mình chọn ở <b>phía trên</b> rồi giơ thẻ.',
    'Giáo viên mở app trên điện thoại → chọn phiên → quét cả lớp một lượt. Máy chiếu cập nhật ngay số học sinh đã trả lời và tỉ lệ đúng.',
    '<b>📈 Phân tích</b>: độ khó, độ phân biệt của từng câu, phương án nhiễu. <b>🏁 Điểm</b>: bảng điểm từng học sinh, xuất Excel.'] },
  card: null, // dùng chung nội dung với "live" (chế độ máy đơn)
  pub: { t: 'Phát đề bằng link và mã QR', b: [
    'Nhập <b>địa chỉ web</b> của phần mềm (sau khi đăng GitHub Pages).',
    'Chọn đề và chế độ (Luyện tập / Kiểm tra) → phần mềm tạo <b>link</b> và <b>mã QR</b>.',
    'Gửi link qua Zalo/Facebook hoặc chiếu mã QR – học sinh quét là vào thẳng đề đó.'] },
  acc: { t: 'Duyệt tài khoản giáo viên', b: [
    'Giáo viên tự đăng ký bằng email; tài khoản ở trạng thái <b>chờ duyệt</b>.',
    'Tích chọn giáo viên → <b>✔ Duyệt đã chọn</b>. <b>⛔ Thu hồi quyền</b> khi giáo viên chuyển trường.',
    '<b>⭐ Đặt / bỏ quản trị trường</b>: quản trị trường được duyệt giáo viên và xoá kết quả của trường mình.'] },
  sch: { t: 'Trường và danh sách giáo viên toàn thành phố', b: [
    'Tải <b>⬇ File mẫu</b>, điền danh sách trường (mã trường, tên trường) → <b>⬆ Tải danh sách trường</b>.',
    'Tương tự với danh sách giáo viên (họ tên, trường, email nếu có). Giáo viên chỉ đăng ký được nếu có tên trong danh sách.'] },
  set: { t: 'Cài đặt chung', b: [
    'Thời gian làm bài kiểm tra / luyện tập, số giây được phép rời màn hình, bắt buộc toàn màn hình, cho xem đáp án sau khi nộp.',
    'Bấm <b>💾 Lưu cho toàn hệ thống</b> – mọi máy học sinh dùng chung cài đặt này.'] },
  srv: { t: 'Kết nối máy chủ và đưa lên GitHub', b: [
    'Nhập apiKey, projectId của Firebase và email quản trị tổng → Lưu → Kiểm tra kết nối.',
    'Bấm <b>📦 Tải gói đưa lên GitHub</b>: được file <code>js/cau-hinh.js</code> và các file cài đặt app. Trên GitHub: Add file → Upload files → kéo thả → Commit changes.',
    'Có thể sửa cấu hình trực tiếp trên GitHub: mở <code>js/cau-hinh.js</code> → ✏️ → sửa → Commit changes.'] },
  me: { t: 'Tài khoản của tôi', b: ['Đổi mật khẩu, đăng xuất. Nên đăng xuất khi dùng máy tính chung.'] },
  gv: { t: 'Đề của giáo viên (Word / PDF) – chuẩn hoá đề', b: [
    'Bấm <b>🛠 Định dạng đề theo mẫu</b> → chọn file Word (.docx) hoặc PDF.',
    'Phần mềm tìm đáp án theo thứ tự: bảng đáp án cuối đề → dòng "Đáp án:" → phương án gạch chân / tô màu / in đậm.',
    'Kiểm tra bảng kết quả: ô đỏ là câu chưa có đáp án – chọn đáp án trực tiếp trong bảng.',
    'Bấm <b>Dùng đề này</b> để học sinh làm, hoặc <b>⬇ Tải đề đã chuẩn hoá (Word)</b> để lưu trữ.',
    '<b>Lưu ý với PDF</b>: PDF không lưu được thông tin gạch chân, nên đề PDF cần có bảng đáp án hoặc dòng "Đáp án:".'] },
  sec: { t: 'Bảo mật', b: ['Mật khẩu quản trị: vào trang quản trị. Mật khẩu cấp cao: đổi cấu hình, xoá dữ liệu. Mỗi máy lưu mật khẩu riêng.'] }
};
HD.card = HD.live;
function huongDan(key) {
  const h = HD[key]; if (!h) return '';
  return `<details class="howto hd"><summary>📘 Hướng dẫn: ${h.t}</summary><ol>${h.b.map(x => `<li>${x}</li>`).join('')}</ol></details>`;
}
