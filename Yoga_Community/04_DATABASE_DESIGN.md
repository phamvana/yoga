# 04. Database Design -- PostgreSQL

## 4.1. Mục tiêu thiết kế

Database hỗ trợ MVP học Yoga, cộng đồng cơ bản và các vai trò người
tập/giáo viên/chủ phòng tập. Thiết kế dùng UUID, khóa ngoại, unique
constraint, chỉ mục và thời gian có timezone.

## 4.2. Quy ước

-   Tên bảng/cột: `snake_case`, tiếng Anh.
-   Khóa chính: UUID.
-   Thời gian: `TIMESTAMPTZ`, lưu UTC; hiển thị theo timezone người
    dùng.
-   Trạng thái: `VARCHAR` có CHECK constraint hoặc PostgreSQL ENUM sau
    khi ổn định.
-   Nội dung linh hoạt: JSONB có kiểm soát schema; không dùng JSONB thay
    thế các quan hệ cốt lõi.
-   Xóa mềm chỉ dùng khi cần khôi phục/audit; dữ liệu cá nhân vẫn phải
    được xóa hoặc ẩn danh theo chính sách.
-   Mọi bảng cần xác định chính sách xóa FK rõ ràng.
-   Migration được quản lý bằng **TypeORM CLI migrations**, không sửa
    schema production thủ công.

## 4.3. Nhóm bảng MVP

### A. Tài khoản và bảo mật

#### `users`

-   `id UUID PK`
-   `email VARCHAR(255) NULL`
-   `username VARCHAR(50) NULL`
-   `display_name VARCHAR(100) NOT NULL`
-   `avatar_url TEXT NULL`
-   `status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'`
-   `country_code CHAR(2) DEFAULT 'VN'`
-   `language VARCHAR(10) DEFAULT 'vi'`
-   `timezone VARCHAR(60) DEFAULT 'Asia/Ho_Chi_Minh'`
-   `created_at`, `updated_at TIMESTAMPTZ`
-   `deleted_at TIMESTAMPTZ NULL`

Email có thể null nếu nhà cung cấp không cung cấp email; danh tính đăng
nhập dựa trên provider subject. Tạo unique index cho email đã chuẩn hóa
khi email tồn tại và còn hiệu lực.

#### `auth_providers`

-   `id UUID PK`
-   `user_id UUID FK users`
-   `provider VARCHAR(20)` -- GOOGLE/FACEBOOK
-   `provider_user_id VARCHAR(255)`
-   `provider_email VARCHAR(255) NULL`
-   `created_at TIMESTAMPTZ`
-   UNIQUE (`provider`, `provider_user_id`)

Không lưu access token của Google/Facebook lâu dài nếu không có nhu cầu
và cơ chế bảo vệ rõ ràng.

#### `roles`

-   `id UUID PK`
-   `name VARCHAR(30) UNIQUE`
-   `description TEXT`

#### `user_roles`

-   `id UUID PK`
-   `user_id UUID FK`
-   `role_id UUID FK`
-   `assigned_by UUID NULL FK users`
-   `assigned_at TIMESTAMPTZ`
-   UNIQUE (`user_id`, `role_id`)

#### `user_devices`

-   `id UUID PK`
-   `user_id UUID FK`
-   `platform VARCHAR(20)`
-   `push_token TEXT`
-   `device_name VARCHAR(100) NULL`
-   `last_seen_at TIMESTAMPTZ`
-   `created_at TIMESTAMPTZ`
-   UNIQUE token theo chính sách thiết bị.

#### `user_sessions`

-   `id UUID PK`
-   `user_id UUID FK users`
-   `device_id UUID NULL FK user_devices`
-   `token_family_id UUID NOT NULL`
-   `refresh_token_hash VARCHAR(255) NOT NULL UNIQUE`
-   `device_name VARCHAR(100) NULL`
-   `ip_address VARCHAR(45) NULL`
-   `user_agent TEXT NULL`
-   `expires_at TIMESTAMPTZ NOT NULL`
-   `revoked_at TIMESTAMPTZ NULL`
-   `replaced_by_session_id UUID NULL FK user_sessions`
-   `created_at`, `updated_at TIMESTAMPTZ`

Dùng để quản lý xoay vòng refresh token (rotation), phát hiện token bị
tái sử dụng (reuse detection) và thu hồi từng phiên hoặc toàn bộ phiên
khi logout/xóa tài khoản.

### B. Hồ sơ

#### `user_profiles`

-   `user_id UUID PK/FK users`
-   `bio TEXT`
-   `city VARCHAR(100)`
-   `country_code CHAR(2)`
-   `experience_level VARCHAR(20)`
-   `goals JSONB`
-   `preferred_styles JSONB`
-   `privacy_settings JSONB`
-   `created_at`, `updated_at`

#### `teacher_profiles`

-   `id UUID PK`
-   `user_id UUID UNIQUE FK users`
-   `introduction TEXT`
-   `experience_years SMALLINT`
-   `teaching_languages JSONB`
-   `verification_status VARCHAR(20)`
-   `created_at`, `updated_at`

#### `teacher_certificates`

-   `id UUID PK`
-   `teacher_id UUID FK teacher_profiles`
-   `certificate_name VARCHAR(200)`
-   `issuing_organization VARCHAR(200)`
-   `issue_date DATE NULL`
-   `expiry_date DATE NULL`
-   `document_storage_key TEXT`
-   `verification_status VARCHAR(20)`
-   `reviewed_by UUID NULL FK users`
-   `reviewed_at TIMESTAMPTZ`

#### `studios`

-   `id UUID PK`
-   `owner_user_id UUID FK users`
-   `name VARCHAR(200)`
-   `description TEXT`
-   `address TEXT`
-   `city VARCHAR(100)`
-   `country_code CHAR(2)`
-   `latitude NUMERIC(10,7) NULL`
-   `longitude NUMERIC(10,7) NULL`
-   `phone VARCHAR(30) NULL`
-   `email VARCHAR(255) NULL`
-   `website TEXT NULL`
-   `status VARCHAR(20)`
-   `created_at`, `updated_at`

#### `studio_teachers`

-   `id UUID PK`
-   `studio_id UUID FK studios`
-   `teacher_user_id UUID FK users`
-   `status VARCHAR(20)`
-   `joined_at TIMESTAMPTZ`
-   UNIQUE (`studio_id`, `teacher_user_id`)

### C. Nội dung học Yoga

#### `yoga_categories`

-   `id UUID PK`
-   `parent_id UUID NULL FK yoga_categories`
-   `name_vi VARCHAR(150)`
-   `slug VARCHAR(180) UNIQUE`
-   `description TEXT`
-   `sort_order INT`
-   `status VARCHAR(20)`

#### `yoga_styles`

-   `id UUID PK`
-   `name_vi VARCHAR(100)`
-   `slug VARCHAR(120) UNIQUE`
-   `description TEXT`
-   `status VARCHAR(20)`

#### `yoga_poses`

-   `id UUID PK`
-   `category_id UUID NULL FK yoga_categories`
-   `name_vi VARCHAR(200)`
-   `sanskrit_name VARCHAR(200) NULL`
-   `slug VARCHAR(220) UNIQUE`
-   `description TEXT`
-   `instructions TEXT`
-   `benefits TEXT`
-   `precautions TEXT`
-   `difficulty_level VARCHAR(20)`
-   `cover_storage_key TEXT NULL`
-   `review_status VARCHAR(20)`
-   `created_by UUID NULL FK users`
-   `reviewed_by UUID NULL FK users`
-   `published_at TIMESTAMPTZ NULL`
-   `created_at`, `updated_at`

#### `pose_media`

-   `id UUID PK`
-   `pose_id UUID FK yoga_poses`
-   `media_type VARCHAR(20)` -- `IMAGE` | `VIDEO`
-   `storage_key TEXT NULL` -- dùng cho ảnh lưu trên Object Storage
-   `external_provider VARCHAR(20) NULL` -- `YOUTUBE` | `VIMEO` (video nhúng MVP)
-   `external_url TEXT NULL` -- link video nhúng MVP
-   `thumbnail_key TEXT NULL`
-   `sort_order INT`
-   CHECK đảm bảo `IMAGE` có `storage_key` và `VIDEO` có `external_url`
    hoặc `storage_key`.

#### `pose_styles`

-   `pose_id UUID FK yoga_poses`
-   `style_id UUID FK yoga_styles`
-   PK (`pose_id`, `style_id`)

#### `learning_programs`

-   `id UUID PK`
-   `title VARCHAR(200)`
-   `slug VARCHAR(220) UNIQUE`
-   `summary TEXT`
-   `description TEXT`
-   `difficulty_level VARCHAR(20)`
-   `goal_type VARCHAR(40)`
-   `estimated_days SMALLINT`
-   `cover_storage_key TEXT`
-   `review_status VARCHAR(20)`
-   `created_by UUID FK users`
-   `reviewed_by UUID NULL FK users`
-   `published_at TIMESTAMPTZ NULL`
-   `created_at`, `updated_at`

#### `lessons`

-   `id UUID PK`
-   `title VARCHAR(200)`
-   `summary TEXT`
-   `content TEXT`
-   `video_provider VARCHAR(20) NULL` -- `YOUTUBE` | `VIMEO` | `STORAGE`
-   `video_url TEXT NULL` -- link video nhúng (MVP)
-   `video_storage_key TEXT NULL` -- dự phòng khi nâng cấp lưu video trên Object Storage
-   `duration_minutes SMALLINT`
-   `difficulty_level VARCHAR(20)`
-   `review_status VARCHAR(20)`
-   `created_by UUID NULL FK users`
-   `created_at`, `updated_at`

#### `program_lessons`

-   `program_id UUID FK learning_programs`
-   `lesson_id UUID FK lessons`
-   `sequence_no INT`
-   `is_required BOOLEAN DEFAULT TRUE`
-   PK (`program_id`, `lesson_id`)
-   UNIQUE (`program_id`, `sequence_no`)

#### `lesson_poses`

-   `lesson_id UUID FK lessons`
-   `pose_id UUID FK yoga_poses`
-   `sequence_no INT`
-   `hold_seconds INT NULL`
-   PK (`lesson_id`, `pose_id`)

#### `user_program_enrollments`

-   `id UUID PK`
-   `user_id UUID FK users`
-   `program_id UUID FK learning_programs`
-   `status VARCHAR(20)`
-   `started_at TIMESTAMPTZ`
-   `completed_at TIMESTAMPTZ NULL`
-   UNIQUE (`user_id`, `program_id`)

#### `user_lesson_progress`

-   `id UUID PK`
-   `user_id UUID FK users`
-   `lesson_id UUID FK lessons`
-   `status VARCHAR(20)`
-   `progress_percent SMALLINT DEFAULT 0`
-   `last_position_seconds INT DEFAULT 0`
-   `started_at TIMESTAMPTZ NULL`
-   `completed_at TIMESTAMPTZ NULL`
-   `updated_at TIMESTAMPTZ`
-   UNIQUE (`user_id`, `lesson_id`)

#### `saved_poses`, `saved_lessons`, `saved_programs`

Mỗi bảng có: - `user_id UUID FK users` - ID đối tượng tương ứng FK -
`created_at TIMESTAMPTZ` - Khóa chính ghép gồm user và đối tượng.

### D. Nhật ký luyện tập

#### `practice_logs`

-   `id UUID PK`
-   `user_id UUID FK users`
-   `practice_date DATE`
-   `started_at TIMESTAMPTZ NULL`
-   `duration_minutes INT CHECK > 0`
-   `style_id UUID NULL FK yoga_styles`
-   `program_id UUID NULL FK learning_programs`
-   `notes TEXT NULL`
-   `visibility VARCHAR(20) DEFAULT 'PRIVATE'`
-   `created_at`, `updated_at`

### E. Cộng đồng

#### `posts`

-   `id UUID PK`
-   `user_id UUID FK users`
-   `content TEXT`
-   `visibility VARCHAR(20)`
-   `status VARCHAR(20)`
-   `created_at`, `updated_at`, `deleted_at`

#### `post_media`

-   `id UUID PK`
-   `post_id UUID FK posts`
-   `media_type VARCHAR(20)`
-   `storage_key TEXT`
-   `thumbnail_key TEXT NULL`
-   `sort_order INT`

#### `comments`

-   `id UUID PK`
-   `post_id UUID FK posts`
-   `user_id UUID FK users`
-   `parent_comment_id UUID NULL FK comments`
-   `content TEXT`
-   `status VARCHAR(20)`
-   `created_at TIMESTAMPTZ`

#### `post_likes`

-   `post_id UUID FK posts`
-   `user_id UUID FK users`
-   `created_at TIMESTAMPTZ`
-   PK (`post_id`, `user_id`)

#### `user_follows`

-   `follower_user_id UUID FK users`
-   `following_user_id UUID FK users`
-   `created_at TIMESTAMPTZ`
-   PK (`follower_user_id`, `following_user_id`)
-   CHECK hai user không trùng nhau.

#### `blocks`

-   `blocker_user_id UUID FK users`
-   `blocked_user_id UUID FK users`
-   `created_at TIMESTAMPTZ`
-   PK (`blocker_user_id`, `blocked_user_id`)

### F. Thông báo và kiểm duyệt

#### `notifications`

-   `id UUID PK`
-   `user_id UUID FK users`
-   `type VARCHAR(50)`
-   `title VARCHAR(200)`
-   `body TEXT`
-   `reference_type VARCHAR(50) NULL`
-   `reference_id UUID NULL`
-   `read_at TIMESTAMPTZ NULL`
-   `created_at TIMESTAMPTZ`

#### `reports`

-   `id UUID PK`
-   `reporter_user_id UUID FK users`
-   `target_type VARCHAR(30)`
-   `target_id UUID`
-   `reason VARCHAR(100)`
-   `description TEXT`
-   `status VARCHAR(20)`
-   `reviewed_by UUID NULL FK users`
-   `reviewed_at TIMESTAMPTZ NULL`
-   `created_at TIMESTAMPTZ`

`target_id` là tham chiếu đa hình, cần kiểm tra đối tượng tồn tại ở
service hoặc thiết kế FK riêng theo từng loại target.

#### `audit_logs`

-   `id UUID PK`
-   `actor_user_id UUID NULL FK users`
-   `action VARCHAR(100)`
-   `entity_type VARCHAR(50)`
-   `entity_id UUID NULL`
-   `metadata JSONB`
-   `created_at TIMESTAMPTZ`

## 4.4. Chỉ mục quan trọng

-   `users`: unique index email chuẩn hóa có điều kiện.
-   `auth_providers`: unique (`provider`, `provider_user_id`).
-   `user_sessions`: unique `refresh_token_hash`; index (`user_id`, `revoked_at`, `expires_at`) và `token_family_id`.
-   `yoga_poses`: unique slug; index category, difficulty,
    review_status.
-   `learning_programs`: unique slug; index review_status, difficulty.
-   `lessons`: index review_status.
-   `user_lesson_progress`: unique user/lesson.
-   `practice_logs`: index (`user_id`, `practice_date DESC`).
-   `posts`: index (`created_at DESC`) có điều kiện cho bài active.
-   `comments`: index (`post_id`, `created_at`).
-   `notifications`: index (`user_id`, `created_at DESC`) và unread
    filter.
-   `messages` ở giai đoạn sau: index conversation/time.

## 4.5. Quy tắc xóa và lưu trữ

-   Tài khoản xóa phải vô hiệu hóa phiên đăng nhập và xử lý dữ liệu cá
    nhân.
-   Bài viết có thể soft-delete để xử lý báo cáo, nhưng cần chính sách
    thời hạn xóa thực tế.
-   Nội dung thư viện đã xuất bản nên có versioning hoặc lịch sử chỉnh
    sửa.
-   Không xóa dây chuyền nội dung học dùng chung khi một giáo viên rời
    hệ thống.
-   Media dùng storage key, không lưu URL ký có thời hạn trong database.
-   Có backup mã hóa, kiểm tra restore định kỳ và giới hạn người truy
    cập.

## 4.6. Bảng để giai đoạn sau

-   `classes`, `class_bookings`, `class_reviews`
-   `events`, `event_registrations`
-   `conversations`, `conversation_members`, `messages`
-   `payments`, `orders`, `refunds`, `payouts`
-   `subscriptions`
-   `translations` hoặc các bảng nội dung đa ngôn ngữ
-   `studio_memberships` và quyền nhân viên phòng tập

## 4.7. Quyết định đã chốt (Giai đoạn 0)

1.  **ORM & Migration:** Dùng **TypeORM** với TypeORM CLI migrations.
2.  **Đăng nhập OAuth không trả email:** **Có cho phép**, dùng cặp
    (`provider`, `provider_user_id`) làm định danh chính; không tự gộp
    tài khoản theo email chưa xác minh.
3.  **Lưu trữ Ảnh & Video (MVP):** **Ảnh** upload qua presigned URL lên
    Object Storage (MinIO local / Cloudflare R2 hoặc AWS S3 production)
    + CDN; **Video** tạm dùng link nhúng (**YouTube/Vimeo**) để tối ưu
    chi phí ban đầu, schema giữ cột `video_storage_key` sẵn sàng nâng
    cấp sau.
4.  **Tải video offline:** **Chưa hỗ trợ** trong MVP.
5.  **Nguồn nội dung bài học:** Hỗ trợ cả đội ngũ nội bộ tạo lẫn giáo
    viên gửi duyệt, đều đi qua `review_status`.
6.  **Quản trị dữ liệu (MVP):** Dùng Admin REST API + Swagger và seed
    data; Web Admin riêng triển khai sau MVP.
7.  **Chính sách lưu/xóa dữ liệu cá nhân & UGC:** Hoàn thiện và phê
    duyệt trước khi phát hành Google Play (Giai đoạn 7).
