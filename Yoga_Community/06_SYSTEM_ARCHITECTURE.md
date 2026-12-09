# 06. Kiến trúc hệ thống

## 6.1. Kiến trúc đã chốt (Giai đoạn 0)

-   Mobile: Flutter/Dart với **Riverpod** (state management) và **GoRouter** (điều hướng).
-   Backend: Node.js, **NestJS**, TypeScript, **TypeORM** (kèm TypeORM CLI migrations) và **OpenAPI/Swagger**.
-   Database: PostgreSQL.
-   Cache/queue: Redis khi cần.
-   Media MVP:
    -   **Ảnh:** Object Storage (MinIO ở local; Cloudflare R2 hoặc AWS S3 ở staging/production) + CDN.
    -   **Video:** Liên kết nhúng (YouTube/Vimeo) để tối ưu chi phí vận hành ban đầu; cấu trúc dữ liệu sẵn sàng nâng cấp lên Object Storage/HLS streaming sau này.
-   Quản trị MVP: Thực hiện qua REST API + Swagger UI (bảo vệ bởi JWT + RBAC) và seed data; chưa xây Web Admin riêng ở MVP.
-   Push: Firebase Cloud Messaging (FCM).
-   Reverse proxy: Nginx.
-   Triển khai: Docker Compose ở giai đoạn đầu; có thể chuyển sang orchestration khi quy mô tăng.

## 6.2. Sơ đồ tổng thể

``` mermaid
flowchart TD
    A[Android Flutter App - Riverpod/GoRouter] -->|HTTPS REST| B[Nginx]
    I[Future iOS App] -->|HTTPS REST| B
    ADM[Admin via Swagger / REST API] -->|HTTPS REST + RBAC| B
    B --> C[NestJS API + TypeORM]
    C --> D[PostgreSQL]
    C --> E[Redis Cache / Queue]
    C --> F[Object Storage - Images]
    F --> G[CDN]
    A -.->|Embed Playback| V[YouTube / Vimeo Video]
    C --> H[Firebase Cloud Messaging]
    C --> J[Google / Facebook OAuth verification]
```

## 6.3. Backend modular monolith

``` text
src/
  modules/
    auth/
    users/
    profiles/
    roles/
    teachers/
    studios/
    yoga-catalog/
    poses/
    lessons/
    programs/
    learning-progress/
    practice-logs/
    posts/
    comments/
    follows/
    notifications/
    reports/
    media/
    admin/
  common/
    guards/
    decorators/
    filters/
    interceptors/
    pipes/
  database/
  storage/
  config/
```

Mỗi module có controller, service, DTO, entity/repository và test phù
hợp. Không tách microservices ở MVP.

## 6.4. Xác thực

-   Flutter nhận token từ SDK Google/Facebook.
-   Ứng dụng gửi credential/token đến backend qua HTTPS.
-   Backend xác minh token với nhà cung cấp, kiểm tra issuer, audience,
    expiry và subject.
-   Backend tìm hoặc tạo liên kết `auth_providers`.
-   Backend cấp access token ngắn hạn và refresh token có thể thu hồi.
-   Refresh token nên được lưu an toàn trên thiết bị; server lưu bản
    hash hoặc cơ chế tương đương để quản lý phiên.
-   Có cơ chế thu hồi phiên khi logout, đổi thông tin bảo mật hoặc xóa
    tài khoản.

## 6.5. Media pipeline (MVP)

### A. Ảnh (Avatar, ảnh tư thế, ảnh bài viết, ảnh chứng chỉ)

1.  Client yêu cầu cấp quyền upload (`POST /api/v1/media/presign`).
2.  Backend xác thực user, kiểm tra MIME type/dung lượng cho phép và tạo presigned upload URL thời hạn ngắn.
3.  Client tải ảnh trực tiếp lên Object Storage (MinIO local / R2 hoặc S3 production).
4.  Client xác nhận hoàn tất (`POST /api/v1/media/confirm`) để backend lưu `storage_key` và metadata.
5.  Worker (nếu bật) tạo thumbnail, loại bỏ EXIF nhạy cảm và kiểm tra chữ ký file.
6.  Database chỉ lưu `storage_key` và metadata, không lưu presigned URL hết hạn.

### B. Video (Bài học và minh họa tư thế)

-   MVP lưu thông tin nguồn nhúng (`video_provider`: `YOUTUBE` / `VIMEO`, `video_url` / `external_video_id`) và phát trực tiếp trong app qua trình phát nhúng tương ứng.
-   Khi quy mô tăng, có thể bổ sung pipeline upload + transcoding HLS vào Object Storage/dịch vụ video chuyên dụng mà không phá vỡ schema hiện tại.

## 6.6. Môi trường

-   Local development: Docker Compose và dữ liệu giả lập.
-   Staging: cấu hình gần production, dùng OAuth app và bucket riêng.
-   Production: secrets riêng, database riêng, backup, monitoring và
    TLS.

Không mở PostgreSQL trực tiếp ra Internet. Chỉ backend được truy cập
database qua network nội bộ.

## 6.7. Khả năng mở rộng

-   API stateless.
-   Phân trang cursor.
-   Cache danh mục và nội dung đọc nhiều.
-   CDN cho ảnh/video.
-   Tác vụ nền cho gửi thông báo, xử lý media và thống kê.
-   Tách dịch vụ chỉ khi có số liệu chứng minh nút thắt.

## 6.8. Triển khai

Docker Compose cho local gồm: `api`, `postgres`, `redis` (khi dùng), `minio` (giả lập Object Storage S3 cho ảnh) và `nginx` (cho staging/production).

File `.env` không đưa vào Git. Cấu hình production phải dùng secret
manager hoặc cơ chế lưu secret an toàn.
