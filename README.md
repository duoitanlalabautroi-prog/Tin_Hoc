# Website ôn tập Tin học 12 — 216 câu

## 1. Tính năng
- 191 câu trắc nghiệm 4 lựa chọn và 25 câu đúng/sai lấy từ file Word.
- Luyện tập toàn bộ câu hỏi: phản hồi ngay sau khi chọn đáp án.
- Thi thử toàn bộ 216 câu: đồng hồ 90 phút, đánh dấu câu đã làm, nộp bài.
- Chấm đúng/sai theo đúng thang điểm bạn cung cấp:
  - 0 ý đúng: 0 điểm
  - 1 ý đúng: 0,1 điểm
  - 2 ý đúng: 0,25 điểm
  - 3 ý đúng: 0,5 điểm
  - 4 ý đúng: 1,0 điểm
- Trắc nghiệm 4 lựa chọn: 0,25 điểm/câu (quy ước chấm được dùng trong bản này).
- Điểm tổng được quy đổi về thang 10 theo tổng điểm tối đa: 191 × 0,25 + 25 × 1 = 72,75.
- Tự lưu lịch sử trên trình duyệt. Khi bật Firebase và đăng nhập cùng email trên thiết bị khác, lịch sử được đồng bộ qua cloud.

## 2. Chạy thử
Mở bằng VS Code và chạy Live Server, hoặc triển khai thư mục này lên Netlify / GitHub Pages / Firebase Hosting.
Không nên chỉ mở file `index.html` bằng `file://` nếu muốn dùng Service Worker/PWA.

## 3. Bật lưu kết quả trên nhiều thiết bị bằng Firebase
### A. Tạo Firebase
1. Vào https://console.firebase.google.com/ và tạo project.
2. Thêm ứng dụng Web, sao chép cấu hình Firebase.
3. Authentication → Sign-in method → bật **Email/Password**.
4. Realtime Database → Create Database. Chọn region `asia-southeast1` nếu có.
5. Mở `firebase-config.js`, thay các giá trị `YOUR_...` bằng cấu hình của dự án.

### B. Database Rules
Vào Realtime Database → Rules, thay bằng:
```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    }
  }
}
```
Nhấn Publish. Mỗi tài khoản chỉ đọc/ghi được dữ liệu của chính tài khoản đó.

### C. Đồng bộ trên điện thoại
1. Deploy website lên một địa chỉ HTTPS (Netlify, GitHub Pages hoặc Firebase Hosting).
2. Mở website trên máy tính, chọn **Tài khoản → Tạo tài khoản**.
3. Mở cùng đường dẫn trên điện thoại, đăng nhập bằng đúng email và mật khẩu đó.
4. Kết quả đã lưu sẽ được tải về từ Firebase. Khi hoàn thành bài mới, dữ liệu tiếp tục đồng bộ.

## 4. Cách deploy nhanh bằng Netlify
- Mở https://app.netlify.com/drop
- Kéo thả toàn bộ thư mục `tin_hoc_12_on_tap_web` (sau khi đã điền firebase-config.js).
- Dùng URL HTTPS Netlify cấp để mở trên máy tính và điện thoại.

## 5. Lưu ý dữ liệu nguồn
- Đáp án được trích theo màu đỏ trong file Word nguồn (không dựa vào in đậm).
- Một số câu trong tài liệu ghi `[Đoạn mã dạng ảnh trong tệp gốc]`; file Word không chứa ảnh đính kèm tương ứng, vì vậy placeholder này được giữ nguyên trong đề.
- Nếu file Word có nội dung nào bị xuống dòng, website giữ nội dung câu hỏi ở dạng văn bản, không thay đổi ý.
- Thời gian thi thử mặc định 90 phút; có thể sửa `90*60` trong `app.js`.
