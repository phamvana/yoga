# 07. API Specification -- Phiên bản 1.1 (Chốt Giai đoạn 0)

**Base path:** `/api/v1`\
**Swagger / OpenAPI:** `/api/docs` (dùng làm contract cho Flutter và công cụ vận hành Admin MVP)\
**Transport:** HTTPS\
**Format:** JSON\
**Authentication:** Bearer access token

## 7.1. Quy ước

-   Thành công trả dữ liệu có cấu trúc ổn định.
-   Lỗi có `code`, `message`, `details` nếu an toàn để trả.
-   Dùng UTC trong API; client hiển thị theo timezone.
-   Danh sách dùng cursor pagination.
-   Không trả thông tin nhạy cảm của tài khoản.
-   Các endpoint ghi dữ liệu cần validation và rate limit.

Ví dụ response:

``` json
{
  "data": {},
  "meta": {
    "requestId": "uuid"
  }
}
```

Ví dụ lỗi:

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu không hợp lệ"
  }
}
```

## 7.2. Authentication

  Method   Endpoint             Mục đích
  -------- -------------------- ------------------------------
  POST     `/auth/google`       Xác thực Google credential
  POST     `/auth/facebook`     Xác thực Facebook credential
  POST     `/auth/refresh`      Làm mới phiên
  POST     `/auth/logout`       Thu hồi phiên hiện tại
  POST     `/auth/logout-all`   Thu hồi tất cả phiên
  GET      `/auth/sessions`     Danh sách phiên đăng nhập đang hoạt động
  DELETE   `/auth/sessions/:id` Thu hồi một phiên cụ thể
  GET      `/auth/me`           Thông tin tài khoản hiện tại
  DELETE   `/users/me`          Yêu cầu xóa tài khoản

## 7.3. Hồ sơ

  Method   Endpoint                  Mục đích
  -------- ------------------------- ---------------------
  GET      `/users/me/profile`       Xem hồ sơ
  PATCH    `/users/me/profile`       Cập nhật hồ sơ
  GET      `/users/:id`              Xem hồ sơ công khai
  POST     `/users/me/devices`       Đăng ký push token
  DELETE   `/users/me/devices/:id`   Gỡ thiết bị

## 7.4. Thư viện Yoga

  Method   Endpoint                      Mục đích
  -------- ----------------------------- ----------------------
  GET      `/yoga/poses`                 Danh sách tư thế
  GET      `/yoga/poses/:id`             Chi tiết tư thế
  GET      `/yoga/styles`                Danh sách phong cách
  GET      `/yoga/categories`            Danh mục
  PUT      `/users/me/saved-poses/:id`   Lưu tư thế
  DELETE   `/users/me/saved-poses/:id`   Bỏ lưu tư thế

Bộ lọc gợi ý: `q`, `difficulty`, `style`, `category`, `cursor`, `limit`.

## 7.5. Chương trình và bài học

  Method   Endpoint                           Mục đích
  -------- ---------------------------------- --------------------------
  GET      `/learning/programs`               Danh sách chương trình
  GET      `/learning/programs/:id`           Chi tiết chương trình
  POST     `/learning/programs/:id/enroll`    Tham gia
  GET      `/learning/lessons/:id`            Chi tiết bài học
  PUT      `/learning/lessons/:id/progress`   Lưu tiến độ
  GET      `/users/me/learning-progress`      Tiến độ của tôi
  GET      `/users/me/enrollments`            Chương trình đã tham gia

Ví dụ cập nhật tiến độ:

``` json
{
  "status": "IN_PROGRESS",
  "progressPercent": 45,
  "lastPositionSeconds": 320
}
```

Backend phải xác thực bài học thuộc chương trình hợp lệ và user có quyền
truy cập.

## 7.6. Nhật ký luyện tập

  Method   Endpoint                   Mục đích
  -------- -------------------------- ---------------------------
  POST     `/practice-logs`           Tạo nhật ký
  GET      `/practice-logs`           Danh sách nhật ký của tôi
  GET      `/practice-logs/:id`       Chi tiết
  PATCH    `/practice-logs/:id`       Cập nhật
  DELETE   `/practice-logs/:id`       Xóa
  GET      `/practice-logs/summary`   Thống kê

## 7.7. Cộng đồng

  Method   Endpoint                Mục đích
  -------- ----------------------- ---------------------
  GET      `/feed`                 Bảng tin
  POST     `/posts`                Tạo bài
  GET      `/posts/:id`            Chi tiết
  DELETE   `/posts/:id`            Xóa bài của mình
  POST     `/posts/:id/likes`      Thích
  DELETE   `/posts/:id/likes`      Bỏ thích
  GET      `/posts/:id/comments`   Danh sách bình luận
  POST     `/posts/:id/comments`   Tạo bình luận
  POST     `/users/:id/follow`     Theo dõi
  DELETE   `/users/:id/follow`     Bỏ theo dõi
  POST     `/users/:id/block`      Chặn
  POST     `/reports`              Báo cáo

## 7.8. Giáo viên và phòng tập

  Method   Endpoint                      Mục đích
  -------- ----------------------------- ---------------------
  GET      `/teachers`                   Tìm giáo viên
  GET      `/teachers/:id`               Hồ sơ giáo viên
  PATCH    `/teachers/me`                Cập nhật hồ sơ
  POST     `/teachers/me/certificates`   Gửi chứng chỉ
  GET      `/studios`                    Tìm phòng tập
  POST     `/studios`                    Tạo hồ sơ phòng tập
  GET      `/studios/:id`                Chi tiết phòng tập

## 7.9. Media Upload (Ảnh MVP)

  Method   Endpoint           Mục đích
  -------- ------------------ --------------------------------------------------
  POST     `/media/presign`   Cấp presigned URL upload ảnh (avatar, bài viết, tư thế, chứng chỉ)
  POST     `/media/confirm`   Xác nhận upload thành công và ghi nhận `storage_key`

*Ghi chú:* MVP chỉ mở presigned upload cho tệp **ảnh** (`image/jpeg`, `image/png`, `image/webp`) có giới hạn dung lượng. Video bài học/tư thế sử dụng liên kết nhúng (`YOUTUBE` / `VIMEO`) khai báo qua metadata nội dung.

## 7.10. Quản trị (Admin / Editor / Moderator -- qua REST API & Swagger ở MVP)

  Method   Endpoint                                       Mục đích
  -------- ---------------------------------------------- -----------------------------------------
  POST     `/admin/yoga/categories`                       Tạo/cập nhật danh mục Yoga (`PATCH /:id`)
  POST     `/admin/yoga/styles`                           Tạo/cập nhật phong cách Yoga (`PATCH /:id`)
  POST     `/admin/yoga/poses`                            Tạo/cập nhật tư thế (`PATCH /:id`)
  POST     `/admin/learning/programs`                     Tạo/cập nhật chương trình (`PATCH /:id`)
  POST     `/admin/learning/lessons`                      Tạo/cập nhật bài học (`PATCH /:id`)
  POST     `/admin/content/:type/:id/approve`             Duyệt nội dung (`pose` / `lesson` / `program`)
  POST     `/admin/content/:type/:id/reject`              Từ chối nội dung kèm lý do
  PATCH    `/admin/teachers/:id/certificates/:certId`     Xác minh hoặc từ chối chứng chỉ giáo viên
  PATCH    `/admin/studios/:id/status`                    Duyệt/từ chối hồ sơ phòng tập
  GET      `/admin/reports`                               Danh sách báo cáo cộng đồng
  PATCH    `/admin/reports/:id`                           Xử lý báo cáo
  PATCH    `/admin/users/:id/status`                      Cập nhật trạng thái user
  PUT      `/admin/users/:id/roles`                       Cấp/thu hồi vai trò cho user

## 7.11. Mã lỗi chuẩn

-   `UNAUTHENTICATED`
-   `FORBIDDEN`
-   `NOT_FOUND`
-   `VALIDATION_ERROR`
-   `CONFLICT`
-   `RATE_LIMITED`
-   `CONTENT_NOT_APPROVED`
-   `ACCOUNT_SUSPENDED`
-   `INTERNAL_ERROR`

Swagger/OpenAPI schema đầy đủ được sinh tự động từ DTO và decorator trong NestJS (`@nestjs/swagger`) ngay từ Giai đoạn 1.
