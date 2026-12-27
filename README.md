# Pi YouTube

> Your Videos. Your Music. Your World.

Nền tảng xem video và nghe nhạc cá nhân hóa, dùng API chính thức của YouTube.
Kiến trúc, giới hạn API và những phần cố ý không làm: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Chạy dự án

Cần Node.js 24.15 trở lên (nhánh 24).

```bash
npm install
cp .env.example .env.local
npm run dev                  # http://localhost:3000
```

Khi thiếu key, trang hiện hướng dẫn cấu hình thay vì dữ liệu giả. Trang xem vẫn phát được video vì trình phát của YouTube không cần key.

## Cấu hình

| Biến | Dùng cho | Bắt buộc |
| --- | --- | --- |
| `YOUTUBE_API_KEY` | Mọi danh sách video, tìm kiếm, kênh, bình luận | Có |
| `NEXT_PUBLIC_APP_URL` | Redirect của Google, sitemap, cookie Secure khi là `https` | Khi triển khai |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập Google, kết nối YouTube | Nếu cần đăng nhập |
| `GOOGLE_OAUTH_REDIRECT_URI` | Địa chỉ callback đăng nhập, nếu khác mặc định | Không |
| `SESSION_SECRET` | Mã hóa cookie phiên, ít nhất 32 ký tự | Nếu cần đăng nhập |

Các bước trong [Google Cloud Console](https://console.cloud.google.com/):

1. Bật **YouTube Data API v3**, tạo API key và giới hạn key cho riêng API này.
2. Tạo OAuth client loại **Web application** với hai redirect URI:
   `{APP_URL}/api/auth/google/callback` và `{APP_URL}/api/youtube-auth/callback`.
3. Trên màn hình chấp thuận OAuth, khai báo scope `youtube.readonly` và `youtube.force-ssl`. Khi ứng dụng còn ở chế độ thử nghiệm, chỉ tài khoản trong danh sách test user đăng nhập được. Mở cho công chúng cần Google xác minh.

Biến có tiền tố `NEXT_PUBLIC_` được đóng vào bản build, nên đổi giá trị thì phải build lại.

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | Sinh kiểu cho route rồi chạy `tsc` |
| `npm test` | Unit test (Vitest) |
| `npm run build` | Production build |
| `npm run test:e2e` | Playwright trên desktop, tablet, mobile. Cần `npm run build` trước, máy có Google Chrome và Internet (phát video YouTube thật) |
