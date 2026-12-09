# Bảng đối chiếu Google Play Data Safety (MVP Android)

Tài liệu này đối chiếu trực tiếp với mã nguồn `backend/` và `mobile/` để khai báo trung thực trên **Google Play Console → App content → Data safety**.

## 1. Tổng quan khai báo

| Câu hỏi Google Play | Câu trả lời | Căn cứ trong mã nguồn |
| :--- | :--- | :--- |
| Ứng dụng có thu thập hoặc chia sẻ dữ liệu người dùng không? | **Có (thu thập để vận hành tài khoản & tính năng)** | `users`, `user_profiles`, `practice_logs`, `posts` |
| Dữ liệu có được mã hóa khi truyền tải (in transit) không? | **Có (HTTPS/TLS bắt buộc)** | `infra/nginx/yoga-api.conf` (TLS 1.2/1.3 + HSTS) |
| Người dùng có thể yêu cầu xóa tài khoản & dữ liệu không? | **Có (ngay trong app + qua web/email)** | `DELETE /api/v1/users/me` & nút trong `ProfileScreen` |
| Ứng dụng có chia sẻ dữ liệu cho mục đích quảng cáo không? | **Không** | Không tích hợp Ad SDK |

## 2. Chi tiết từng nhóm dữ liệu thu thập

| Nhóm dữ liệu Google Play | Mục đích | Bắt buộc hay Tùy chọn | Chia sẻ bên thứ 3 |
| :--- | :--- | :--- | :--- |
| **Personal info — Name** (`display_name`) | App functionality, Account management | Bắt buộc (khi đăng nhập) | Không |
| **Personal info — Email address** (`email`) | Account management (từ Google/Facebook nếu có) | Tùy chọn | Không |
| **Personal info — User IDs** (`users.id`, `provider_user_id`) | App functionality, Account management, Security | Bắt buộc | Không |
| **Photos and videos — Photos** (avatar, ảnh bài viết, ảnh chứng chỉ) | App functionality | Tùy chọn | Chỉ lưu trên Object Storage/CDN hạ tầng |
| **Health and fitness — Fitness info** (trình độ Yoga, mục tiêu, tiến độ bài học, nhật ký luyện tập riêng tư) | App functionality, Personalization | Tùy chọn | Không |
| **App activity — User-generated content** (bài viết, bình luận, lượt thích) | App functionality, Community | Tùy chọn | Không |
| **Device or other IDs** (FCM push token trong `user_devices`) | App functionality (thông báo đẩy), Security | Tùy chọn | Firebase Cloud Messaging |

## 3. Lưu ý tuân thủ Google Play UGC Policy

- [x] Có màn hình hiển thị Điều khoản sử dụng & Chính sách quyền riêng tư trước khi đăng nhập (`OnboardingScreen`).
- [x] Có nút **Báo cáo nội dung/tài khoản** ngay trên từng bài viết (`CommunityScreen` → `POST /api/v1/reports`).
- [x] Có nút **Chặn người dùng** ẩn ngay bài viết & ngăn tương tác (`CommunityScreen` → `POST /api/v1/users/:id/block`).
- [x] Có cơ chế kiểm duyệt xử lý báo cáo (`GET/PATCH /api/v1/admin/reports` với hành động `HIDE_POST`, `HIDE_COMMENT`, `SUSPEND_USER`).
- [x] Có nút **Yêu cầu xóa tài khoản** dễ tìm trong tab `Cá nhân` (`ProfileScreen` → `DELETE /api/v1/users/me`) và cần gắn thêm URL web xóa tài khoản trên Google Play Console.
