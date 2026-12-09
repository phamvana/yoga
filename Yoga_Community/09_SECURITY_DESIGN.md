# 09. Security, Privacy & Content Safety

## 9.1. Xác thực OAuth

-   Dùng SDK chính thức của Google/Facebook.
-   Backend xác minh token với issuer/audience/expiry/subject.
-   Không tin email hoặc user ID do client tự khai.
-   Dùng provider subject làm định danh liên kết.
-   Quy trình liên kết provider thứ hai cần chứng minh quyền kiểm soát
    tài khoản hiện tại và tài khoản mới.
-   Không tự động gộp hai tài khoản chỉ vì email trùng nếu chưa xác minh
    đáng tin cậy.

## 9.2. Phiên đăng nhập

-   Access token thời hạn ngắn.
-   Refresh token có thể thu hồi, xoay vòng và phát hiện reuse.
-   Lưu token trong secure storage của Android.
-   Logout thu hồi refresh token phía server.
-   Hỗ trợ xem và đăng xuất thiết bị khác.

## 9.3. Phân quyền

-   RBAC kết hợp kiểm tra quyền sở hữu.
-   Mọi endpoint truy cập tài nguyên theo ID phải kiểm tra quyền ở
    server.
-   Không dựa vào việc ẩn nút trên app.
-   Admin/editor/moderator dùng quyền tối thiểu cần thiết.
-   Hành động nhạy cảm ghi audit log.

## 9.4. Bảo vệ API

-   HTTPS/TLS.
-   Validation DTO và giới hạn kích thước request.
-   Rate limiting cho login, comment, post, report và upload.
-   Chống brute force, spam và enumeration.
-   CORS giới hạn origin phù hợp với client web nếu có.
-   Không trả stack trace hoặc dữ liệu nội bộ ra client.
-   Quản lý secret ngoài Git.
-   Cập nhật dependency và quét lỗ hổng định kỳ.

## 9.5. Bảo vệ dữ liệu

-   PostgreSQL không mở public.
-   Mã hóa backup và truyền tải.
-   Tài khoản database theo nguyên tắc least privilege.
-   Tách dữ liệu production và staging.
-   Log không chứa token, thông tin xác thực hoặc nội dung riêng tư
    không cần thiết.
-   Có retention policy cho log, media và dữ liệu tài khoản.
-   Kiểm tra restore backup định kỳ.

## 9.6. Upload ảnh & Nhúng video (MVP)

-   MVP chỉ mở presigned upload cho tệp **ảnh** (`image/jpeg`, `image/png`, `image/webp`); kiểm tra MIME type, chữ ký file (magic bytes) và giới hạn dung lượng.
-   Tên object ngẫu nhiên, không dùng tên file do người dùng làm storage
    path.
-   Upload bằng presigned URL thời hạn ngắn lên Object Storage.
-   Không cho phép thực thi file tải lên.
-   Với **video nhúng** (YouTube/Vimeo ở MVP): kiểm tra chặt định dạng URL theo danh sách domain được phép (allowlist) ở backend để tránh liên kết độc hại/XSS.
-   Khi nâng cấp upload video riêng ở giai đoạn sau: bổ sung giới hạn thời lượng, thumbnail/transcoding và kiểm duyệt nội dung.
-   Không lưu public URL vĩnh viễn nếu cần kiểm soát quyền riêng tư.

## 9.7. An toàn nội dung Yoga

-   Nội dung hướng dẫn phải có biên tập viên chịu trách nhiệm.
-   Nêu rõ cấp độ và điều kiện thực hiện.
-   Nêu lưu ý/chống chỉ định đã được chuyên gia rà soát.
-   Không khẳng định tư thế chữa bệnh.
-   Khuyến nghị dừng tập khi đau, chóng mặt hoặc có dấu hiệu bất thường.
-   Nội dung cộng đồng cần nhãn phân biệt với thư viện đã xác minh.
-   Có quy trình gỡ nội dung sai lệch hoặc gây nguy hiểm.

## 9.8. An toàn cộng đồng

-   Báo cáo nội dung/tài khoản.
-   Chặn người dùng.
-   Giới hạn bình luận và tương tác.
-   Kiểm duyệt spam, quấy rối và nội dung bất hợp pháp.
-   Có hướng dẫn cộng đồng và quy trình khiếu nại.
-   Nội dung do người dùng tạo phải đáp ứng chính sách Google Play về
    UGC.

## 9.9. Quyền riêng tư và tuân thủ

-   Công bố chính sách quyền riêng tư và điều khoản.
-   Chỉ thu thập dữ liệu cần thiết.
-   Nêu rõ mục đích xử lý, thời gian lưu, bên nhận dữ liệu và cách liên
    hệ.
-   Có chức năng yêu cầu xóa tài khoản và dữ liệu.
-   Xem xét quy định bảo vệ dữ liệu cá nhân áp dụng tại Việt Nam, bao
    gồm các quy định có hiệu lực tại thời điểm phát hành.
-   Nếu mở rộng quốc tế, rà soát thêm nghĩa vụ theo khu vực người dùng.
-   Khai báo Data Safety trên Google Play trung thực với SDK và luồng dữ
    liệu thực tế.

## 9.10. Checklist trước phát hành (Cập nhật Giai đoạn 7)

-   [x] OAuth token được xác minh ở backend (`OAuthVerifierService` + E2E test).
-   [x] Kiểm tra quyền (RBAC + ownership) trên mọi endpoint (unit + E2E test).
-   [x] Rate limit được bật (`ThrottlerModule` + `@Throttle` trên login/post/comment/report/upload).
-   [x] Không có secret trong repository (`.gitignore` chặn `.env`, `.keystore`, `google-services.json`).
-   [x] Cấu hình Database không mở public trong production (`infra/docker-compose.prod.yml` dùng mạng `internal`).
-   [x] Backup và restore đã thử thành công trên PostgreSQL 16 (`scripts/backup-db.cmd`, `scripts/restore-db.cmd`).
-   [x] Báo cáo/chặn hoạt động (đã kiểm chứng bằng E2E test).
-   [x] Quy trình xóa tài khoản hoạt động (thu hồi phiên + ẩn danh + vô hiệu hóa JWT ngay lập tức, đã kiểm chứng E2E).
-   [x] UGC moderation đáp ứng chính sách Google Play (`POST /reports`, `POST /users/:id/block`, `PATCH /admin/reports/:id`, `docs/release/TERMS_AND_COMMUNITY_GUIDELINES_VI.md`).
-   [x] Bảng đối chiếu Google Play Data Safety đã lập khớp mã nguồn (`docs/release/GOOGLE_PLAY_DATA_SAFETY.md`).
-   [ ] HTTPS/TLS chạy thực tế trên domain production (cấu hình sẵn tại `infra/nginx/yoga-api.conf`, cần gắn domain & chứng chỉ Let's Encrypt khi deploy VPS/Cloud).
-   [ ] Chính sách quyền riêng tư công khai trên URL web (`docs/release/PRIVACY_POLICY_VI.md` đã soạn, cần đăng lên website trước khi submit Google Play).
-   [ ] Nội dung Yoga phát hành chính thức được chuyên gia/biên tập viên ký duyệt cuối cùng và kiểm thử trên thiết bị Android thật (Internal/Closed Testing).
