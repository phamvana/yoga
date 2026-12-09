# 10. Development Roadmap & Acceptance Plan

## 10.1. Nguyên tắc

Phát triển theo từng mốc có thể kiểm thử. Không xây tất cả chức năng
cùng lúc. Mỗi giai đoạn phải có đầu ra, demo và tiêu chí nghiệm thu.

## 10.2. Giai đoạn 0 -- Chốt yêu cầu và thiết kế (Đã chốt baseline v1.1)

Quyết định đã chốt:
-   **Ưu tiên MVP:** Học Yoga (Thư viện, Chương trình, Bài học, Nhật ký, Bảo mật/Quản trị) là P0; Cộng đồng, Giáo viên & Phòng tập là P1.
-   **Stack kỹ thuật:** Flutter (`Riverpod` + `GoRouter`, Android tối thiểu API 24) + NestJS (`TypeORM` + Swagger) + PostgreSQL + Redis + MinIO/Object Storage.
-   **Media MVP:** Ảnh upload lên Object Storage + CDN; Video nhúng YouTube/Vimeo, không tải offline.
-   **Quản trị MVP:** REST API + Swagger (RBAC) + Seed data; Web Admin riêng để Giai đoạn 8.
-   **Điều hướng UI:** 4 tab chính (`Hôm nay`, `Học Yoga`, `Cộng đồng`, `Cá nhân`).

Đầu việc còn lại song song trước phát hành:
-   Chuẩn bị bộ dữ liệu học mẫu (15–20 tư thế, 2–3 chương trình có biên tập viên rà soát an toàn).
-   Hoàn thiện văn bản Chính sách quyền riêng tư & Điều khoản trước Giai đoạn 7.

Nghiệm thu:
-   Các yêu cầu có mã FR.
-   Không còn mâu thuẫn giữa SRS, database, ERD, API và UI.
-   Các nội dung an toàn Yoga có người chịu trách nhiệm biên tập.

## 10.3. Giai đoạn 1 -- Nền tảng kỹ thuật

-   Tạo repository và quy tắc branching.
-   Khởi tạo Flutter (`Riverpod` + `GoRouter`, Android `minSdkVersion 24`).
-   Khởi tạo NestJS (`TypeORM`, `@nestjs/swagger`, validation & error format chuẩn).
-   Docker Compose cho local (`postgres`, `redis`, `minio`).
-   PostgreSQL TypeORM migrations cho schema MVP + script seed dữ liệu mẫu (roles, danh mục, tư thế mẫu).
-   CI lint/test/build.
-   Logging, configuration và health check.

Nghiệm thu: - Developer khác có thể clone và chạy theo README. -
Migration chạy được trên database mới. - Secret không nằm trong Git.

## 10.4. Giai đoạn 2 -- Tài khoản và hồ sơ

-   Google/Facebook sign-in.
-   Liên kết provider.
-   Access/refresh token.
-   Hồ sơ cá nhân.
-   Chọn trình độ, mục tiêu và sở thích.
-   Quản lý phiên và xóa tài khoản.

Nghiệm thu: - Token không hợp lệ bị từ chối. - User không thể đọc/sửa hồ
sơ riêng của người khác. - Logout thu hồi phiên. - Tài khoản có thể yêu
cầu xóa.

## 10.5. Giai đoạn 3 -- Thư viện Yoga

-   Danh mục.
-   Phong cách Yoga.
-   Tư thế.
-   Media.
-   Tìm kiếm/lọc.
-   Lưu yêu thích.
-   Admin REST API + Swagger (RBAC) và seed data để nhập/duyệt nội dung.

Nghiệm thu: - Chỉ nội dung đã duyệt xuất hiện công khai. - Bộ lọc và tìm
kiếm trả kết quả đúng. - Media có quyền truy cập phù hợp. - Nội dung có
hướng dẫn và cảnh báo an toàn.

## 10.6. Giai đoạn 4 -- Chương trình và tiến độ học

-   Chương trình.
-   Bài học.
-   Sắp xếp bài học.
-   Đăng ký chương trình.
-   Tiến độ bài học.
-   Tiếp tục bài đang học.
-   Nhật ký luyện tập.

Nghiệm thu: - Tiến độ lưu chính xác qua nhiều phiên. - Không thể ghi
hoàn thành bài không được phép truy cập. - Nhật ký mặc định riêng tư. -
Thống kê tổng thời lượng khớp dữ liệu.

## 10.7. Giai đoạn 5 -- Cộng đồng cơ bản

-   Bài viết.
-   Ảnh.
-   Thích/bình luận.
-   Theo dõi.
-   Báo cáo/chặn.
-   Thông báo.

Nghiệm thu: - Người bị chặn không thể tiếp tục tương tác trái quy tắc. -
Nội dung riêng tư không xuất hiện sai đối tượng. - Có quy trình xử lý
báo cáo. - Bảng tin có phân trang và giới hạn tải.

## 10.8. Giai đoạn 6 -- Giáo viên và phòng tập

-   Hồ sơ giáo viên.
-   Chứng chỉ và quy trình xác minh.
-   Đề xuất nội dung.
-   Hồ sơ phòng tập cơ bản.
-   Tìm kiếm theo khu vực.

Nghiệm thu: - Huy hiệu xác minh chỉ do quy trình quản trị cấp. - Giáo
viên chỉ sửa dữ liệu của mình. - Chủ phòng tập chỉ quản lý tài nguyên
được phân quyền.

## 10.9. Giai đoạn 7 -- Beta và Google Play

-   Kiểm thử unit, integration, API và UI.
-   Kiểm thử trên thiết bị Android thật.
-   Kiểm thử tải và bảo mật.
-   Hoàn thiện icon, screenshots, mô tả store.
-   Hoàn thiện privacy policy, Data Safety và UGC moderation.
-   Phát hành internal/closed testing trước production.

Nghiệm thu: - Không còn lỗi nghiêm trọng/cao chưa có phương án xử lý. -
Có backup và quy trình rollback. - Hoàn tất checklist Google Play hiện
hành. - Có kênh tiếp nhận phản hồi và hỗ trợ người dùng.

## 10.10. Giai đoạn 8 -- Mở rộng

-   iOS app dùng chung backend.
-   Web Admin CMS riêng (Next.js / React) thay cho thao tác qua Swagger.
-   Bản tiếng Anh.
-   Nhóm, sự kiện và nhắn tin nâng cao.
-   Đặt lớp và thanh toán khi mô hình kinh doanh được xác nhận.
-   Nâng cấp lưu trữ & Video streaming HLS tối ưu (Object Storage / Cloudflare Stream / Mux).
-   AI chỉ triển khai khi có dữ liệu, đánh giá an toàn và nhu cầu rõ
    ràng.

## 10.11. Thứ tự ưu tiên MVP

  Ưu tiên   Chức năng
  --------- ----------------------------------------
  P0        Đăng nhập, hồ sơ, thư viện Yoga
  P0        Bài học, chương trình, tiến độ
  P0        Nhật ký luyện tập
  P0        Quản trị và duyệt nội dung
  P0        Bảo mật, xóa tài khoản, quyền riêng tư
  P1        Giáo viên và hồ sơ phòng tập
  P1        Bài viết cộng đồng, thích, bình luận
  P1        Push notification
  P2        Nhắn tin, nhóm, sự kiện
  P2        Đặt lớp, thanh toán, thuê bao

## 10.12. Definition of Done

Một chức năng chỉ được xem là hoàn thành khi: - Có yêu cầu và tiêu chí
chấp nhận. - Có UI states đầy đủ. - Có API validation và
authorization. - Có migration nếu thay đổi dữ liệu. - Có
unit/integration test phù hợp. - Có xử lý lỗi và logging. - Có cập nhật
tài liệu. - Đã kiểm thử trên thiết bị/môi trường mục tiêu.
