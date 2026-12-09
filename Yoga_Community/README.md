# Yoga Community -- Bộ tài liệu dự án

**Phiên bản tài liệu:** 1.1 (Chốt thiết kế Giai đoạn 0)\
**Thị trường khởi đầu:** Việt Nam\
**Nền tảng phát hành đầu tiên:** Android\
**Ngôn ngữ giao diện:** Tiếng Việt\
**Định hướng:** Ứng dụng học Yoga kết hợp cộng đồng.

## Danh mục tài liệu

  -----------------------------------------------------------------------
  File                                Nội dung
  ----------------------------------- -----------------------------------
  01_PROJECT_OVERVIEW.md              Tổng quan, mục tiêu, phạm vi và giả
                                      định

  02_SRS.md                           Đặc tả yêu cầu phần mềm

  03_USER_ROLES_PERMISSIONS.md        Vai trò và phân quyền

  04_DATABASE_DESIGN.md               Thiết kế cơ sở dữ liệu

  05_ERD.md                           Sơ đồ quan hệ dữ liệu

  06_SYSTEM_ARCHITECTURE.md           Kiến trúc công nghệ

  07_API_SPECIFICATION.md             Đặc tả API dự kiến

  08_UI_UX_DESIGN.md                  Cấu trúc giao diện và luồng sử dụng

  09_SECURITY_DESIGN.md               Bảo mật, quyền riêng tư và an toàn
                                      nội dung

  10_DEVELOPMENT_ROADMAP.md           Lộ trình phát triển và tiêu chí
                                      nghiệm thu
  -----------------------------------------------------------------------

## Nguyên tắc & Quyết định đã chốt (Giai đoạn 0)

1.  Android trước (tối thiểu Android 7.0 / API 24), iOS sau; dùng **Flutter (Riverpod + GoRouter)** để chia sẻ phần lớn mã nguồn mobile.
2.  Backend **NestJS + TypeScript + TypeORM** độc lập với ứng dụng mobile, cung cấp REST API + Swagger dùng chung cho Android và iOS.
3.  **PostgreSQL** là nguồn dữ liệu nghiệp vụ chính, quản lý schema qua TypeORM migration.
4.  **Thứ tự ưu tiên MVP:** Tập trung **Học Yoga** (Thư viện, Chương trình, Bài học, Nhật ký) là P0; **Cộng đồng, Giáo viên & Phòng tập** là P1.
5.  **Media MVP:** Ảnh upload lên Object Storage (MinIO local / Cloudflare R2 hoặc AWS S3 production) + CDN; Video tạm dùng link nhúng (YouTube/Vimeo) để tối ưu chi phí ban đầu và chưa hỗ trợ tải offline.
6.  **Quản trị MVP:** Dùng REST API + Swagger (bảo vệ bằng RBAC) kết hợp Seed data; xây Web Admin riêng ở giai đoạn sau.
7.  **Điều hướng UI:** Thanh điều hướng chính gọn gồm 4 tab (`Hôm nay`, `Học Yoga`, `Cộng đồng`, `Cá nhân`).
8.  Nội dung học Yoga phải được biên tập và kiểm duyệt chuyên môn.
9.  Không đưa thanh toán, quảng cáo hoặc thuê bao vào MVP.
10. Thiết kế dữ liệu có khả năng mở rộng ra quốc tế, nhưng MVP chỉ tối ưu cho người dùng Việt Nam.
