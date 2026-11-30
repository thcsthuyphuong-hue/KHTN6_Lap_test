/* =====================================================================
   CẤU HÌNH PHẦN MỀM – quản trị viên có thể sửa trực tiếp trên GitHub
   (bấm biểu tượng ✏️ "Edit this file" → sửa → Commit changes).
   - backend: 'firebase' (chế độ thành phố) | 'sheets' | 'local'
   - fb: cấu hình Firebase (apiKey, projectId, email quản trị tổng)
   - settings: testMinutes (phút làm bài kiểm tra), practiceMinutes, graceSec (số giây
     được phép rời màn hình trước khi bị ghi vi phạm), fullscreen, showAnswers, source
   - pubUrl: địa chỉ trang web sau khi đăng GitHub Pages
   ===================================================================== */
window.APP_CFG = {
  "backend": "firebase",
  "sheetUrl": "",
  "fb": {
    "apiKey": "AIzaSyDlqS0xIrho6yMHujr622qYtLtdEmT2wLE",
    "projectId": "khtn6-99d16",
    "super": "cannv1974@gmail.com"
  },
  "settings": {
    "testMinutes": 45,
    "showAnswers": false,
    "graceSec": 6,
    "fullscreen": true,
    "practiceMinutes": 45,
    "source": "both"
  },
  "pubUrl": "https://thcsthuyphuong-hue.github.io/KHTN6_Lap_test/"
};

/* Đề do giáo viên soạn (null = không có) và danh sách học sinh nhúng sẵn */
window.GV_BANK_EMB = null;
window.ROSTER_EMB = [];
