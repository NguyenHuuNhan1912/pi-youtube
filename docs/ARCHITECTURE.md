# Kiến trúc Pi YouTube

## Nguyên tắc

- **Server Components là mặc định.** Phần có tương tác hoặc đọc dữ liệu trên thiết bị là Client Component.
- **Vỏ tĩnh, nội dung stream.** `cacheComponents` prerender header, sidebar và skeleton. Dữ liệu YouTube nằm trong `<Suspense>`.
- **Một cửa ra YouTube.** Chỉ `lib/youtube/client.ts` gọi Data API; key chỉ có trên server và gửi qua header.
- **Không giả lập.** Thiếu key hoặc quyền thì hiện hướng dẫn, không hiện dữ liệu giả.
- **Một trình phát.** Cả ứng dụng chỉ có một iframe YouTube, không bao giờ bị thay hay che.

## Cấu trúc

```
app/[locale]/         các trang; [...path] chỉ để URL lạ nhận trang 404 đã dịch
app/api/auth/         đăng nhập, callback, phiên, đăng xuất
app/api/youtube-auth/ xin, nhận và thu hồi quyền YouTube
app/api/youtube/      dữ liệu công khai, dùng API key
app/api/me/           dữ liệu của người dùng, dùng token của họ
components/           theo tính năng; ui/ là phần dùng chung; icons.tsx là nơi duy nhất khai báo icon
hooks/                phiên, phân trang, thao tác với video
lib/auth/             cookie mã hóa, luồng OAuth, token
lib/youtube/          client, lỗi, schema (Zod), api (công khai, có cache), account (cá nhân, không cache)
lib/player/           queue (hàm thuần), youtube-manager, audio-manager
lib/storage/          IndexedDB
stores/               Zustand; mỗi store tự lưu xuống localStorage hoặc IndexedDB
messages/             10 ngôn ngữ; vi.json là bản chuẩn để kiểm tra kiểu
```

## Trình phát

`PlayerFrame` nằm trong layout gốc và không bao giờ rời chỗ trong DOM, vì di chuyển iframe sẽ tải lại nó. Trang xem và Shorts chỉ đặt một "dock" trống; khung phát được đặt đè đúng lên dock. Rời trang thì cùng khung đó thu về góc màn hình.

- Shorts cuộn bằng chính trang (`hooks/use-snapping-page.ts`), vì con lăn và thao tác vuốt trên trình phát chỉ tới được trang, không tới danh sách bên trong. Không đặt lớp phủ lên trình phát để bắt thao tác.
- Điện thoại dừng trình phát khi trang bị ẩn; `lib/player/resume-on-return.ts` phát tiếp khi người nghe quay lại. Màn hình được giữ sáng trong lúc phát (`hooks/use-wake-lock.ts`, chỉ có trên HTTPS).
- `/listen` là màn hình nghe nền đen: cùng một trình phát, không bị che.
- `stores/player.store.ts` giữ hàng chờ và trạng thái, không biết gì về YouTube.
- `lib/player/youtube-manager.ts` là nơi duy nhất gọi IFrame API.
- Tải lại trang không tự phát lại; hàng chờ vẫn còn.
- Nhạc của người dùng dùng `HTMLAudioElement` và Media Session. Hai nguồn phát không chạy cùng lúc.

## Đăng nhập và quyền

- Không có cơ sở dữ liệu. Phiên và token nằm trong hai cookie HttpOnly, mã hóa bằng `SESSION_SECRET`. Đổi khóa này là đăng xuất mọi người.
- Đăng nhập chỉ xin danh tính. Quyền đọc YouTube và quyền quản lý được xin riêng, khi người dùng bấm.
- **Tài khoản YouTube đang tắt.** `youtubeAccountEnabled` trong `lib/features.ts` khóa danh sách phát, video đã thích, đăng ký và bình luận của tài khoản; giao diện vẫn hiện kèm nhãn "Sắp có". Đổi thành `true` để mở lại. Đăng nhập Google không bị ảnh hưởng.
- OAuth dùng state, nonce và PKCE; mỗi lần đăng nhập chỉ dùng được một lần. Địa chỉ quay về chỉ nhận đường dẫn nội bộ.
- Mọi request ghi phải có `Origin` của chính trang.
- ID người dùng là HMAC của Google subject, không phải email.
- Dữ liệu của khách ở lại thiết bị sau khi đăng nhập. Không có gì để gộp hay ghi đè, vì không có bản trên máy chủ.

## Quyết định đáng chú ý

- **Ngôn ngữ:** luôn bắt đầu bằng tiếng Việt, bỏ qua `Accept-Language`. Lựa chọn trong Cài đặt được nhớ bằng cookie. Tiếng Việt không có tiền tố URL.
- **Theme và sidebar:** một script trong `<head>` đọc localStorage và đặt `data-theme`, `data-sidebar` lên `<html>` trước lần vẽ đầu tiên.
- **Lỗi API được cache ngắn (60 giây)** để trang hết quota không gọi lại API ở mỗi request.
- **Màu nút chính:** chữ tối trên `#16A34A`, vì chữ trắng chỉ đạt tương phản khoảng 3,3:1 (WCAG AA cần 4,5:1). Vì vậy hover sáng lên `#22C55E`; `#15803D` dùng cho chữ và liên kết ở nền sáng. Text Secondary nền sáng chỉnh nhẹ thành `#617064` cũng vì tương phản.

- **Icon:** toàn bộ là Iconsax kiểu Bulk, khai báo tại `components/icons.tsx`.
- **Tìm kiếm không tự tải thêm:** mỗi trang kết quả tốn 1 trong 100 lượt mỗi ngày, nên phải bấm "Xem thêm". Riêng Shorts tự tải thêm khi còn 3 video; kết quả được cache theo ngày.
- **CSP cho phép script nội tuyến:** trang được dựng sẵn nên không thể gắn nonce cho từng request.

## Design tokens

Khai báo tại `app/globals.css`. Component chỉ dùng tên ngữ nghĩa: `background`, `surface`, `surface-elevated`, `foreground`, `muted-foreground`, `border`, `hover`, `primary`, `primary-soft`, `primary-text`. Chữ dùng Be Vietnam Pro, số liệu dùng Geist.

## Giới hạn thực tế của YouTube (tra cứu 27/12/2026)

Nguồn: [quota](https://developers.google.com/youtube/v3/determine_quota_cost), [lịch sử thay đổi](https://developers.google.com/youtube/v3/revision_history), [chính sách](https://developers.google.com/youtube/terms/developer-policies), [thương hiệu](https://developers.google.com/youtube/terms/branding-guidelines), [IFrame API](https://developers.google.com/youtube/iframe_api_reference).

| Yêu cầu | Thực tế | Hướng xử lý |
| --- | --- | --- |
| Tìm kiếm | `search.list` chỉ có 100 lượt/ngày cho cả dự án | Chỉ gọi khi gửi từ khóa, cache mạnh, xin tăng quota trước khi ra mắt |
| Gợi ý tìm kiếm | Data API không có endpoint | Ghép từ tên bài và từ khóa trong bảng xếp hạng nhạc (cache một ngày), lịch sử tìm, bài đã nghe và kênh theo dõi; so khớp ngay trên trình duyệt |
| Các lệnh đọc khác | 1 unit/lượt, 10.000 unit/ngày | Cache theo vùng và ngôn ngữ |
| Like, đăng ký, sửa playlist, bình luận | 50 unit/lượt, tức khoảng 200 thao tác/ngày cho mọi người dùng | Cập nhật giao diện trước, gộp thao tác, xin tăng quota |
| Trending, Popular | Từ 7/2025 `mostPopular` chỉ gồm Music, Movies, Gaming | Ghi đúng tên nguồn; chủ đề khác phải dùng search |
| Đề xuất cá nhân, lịch sử xem YouTube | Data API không cung cấp | Chỉ dùng dữ liệu cục bộ và ghi rõ |
| Shorts | Không có endpoint riêng | Lọc theo thời lượng, không gọi là feed Shorts chính thức |
| Phát nền, tách audio | Chính sách cấm | Không làm; chỉ nhạc của chính người dùng mới phát nền |
| Hình trong hình | IFrame API không có lệnh bật PiP | Dùng nút của trình duyệt; Cài đặt cho biết có hỗ trợ hay không |
| Danh sách Xem sau của tài khoản | API không trả về | Danh sách Xem sau riêng trên thiết bị |
| Video liên quan | Đã bỏ khỏi API | Video khác cùng kênh và video phổ biến, ghi đúng nguồn |
| Album, nghệ sĩ | API không có | Nghệ sĩ là các kênh trong bảng xếp hạng nhạc; không có trang album |
| Chọn chất lượng mặc định | Không còn trong tài liệu IFrame API | Không đưa vào Cài đặt |
| Mini Player | Player tối thiểu 200×200 px | Mini Player phải tuân theo |
| Lưu dữ liệu API | Tối đa 30 ngày với dữ liệu không cần đăng nhập | Lưu ID trong playlist, làm mới metadata |
| Tên sản phẩm | Không được chứa "YouTube" hoặc biến thể | Giữ tên Pi YouTube; chủ dự án cho biết đã được cấp phép. Nên lưu văn bản cho phép để dùng khi Google xét duyệt |

## Khác với đề bài ban đầu

- **React Hook Form:** không cài. Form lớn nhất có bốn ô; HTML và `FormData` là đủ.
- **Nút Google Identity Services:** không dùng. Đăng nhập đi qua redirect ở máy chủ nên không cần nạp script của Google.

## Trước khi phát hành

1. Thử đăng nhập và kết nối YouTube với OAuth client thật.
2. Xin tăng quota: 100 lượt tìm kiếm mỗi ngày không đủ cho người dùng công khai.
3. Gửi Google xác minh ứng dụng, vì `youtube.force-ssl` là scope nhạy cảm.
