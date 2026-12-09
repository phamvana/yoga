# 02. Software Requirements Specification (SRS)

**Sản phẩm:** Yoga Community\
**Phiên bản:** 1.1 -- MVP Android (Chốt Giai đoạn 0)\
**Ngôn ngữ:** Tiếng Việt

## 2.1. Mục đích

Tài liệu xác định yêu cầu chức năng và phi chức năng làm cơ sở thiết kế
UI/UX, database, API, kiểm thử và nghiệm thu.

## 2.2. Phạm vi MVP

Ứng dụng học Yoga là trọng tâm. Các chức năng xã hội hỗ trợ người học
chia sẻ, hỏi đáp và kết nối. Giáo viên có thể đóng góp nội dung sau khi
được cấp quyền phù hợp. Chủ phòng tập có hồ sơ cơ bản, chưa có bộ công
cụ vận hành thương mại.

## 2.3. Yêu cầu chức năng

### FR-01 -- Tài khoản và xác thực

-   Đăng nhập/đăng ký bằng Google.
-   Đăng nhập/đăng ký bằng Facebook.
-   Backend xác minh token với nhà cung cấp.
-   Tạo một tài khoản nội bộ và liên kết một hoặc nhiều phương thức đăng
    nhập.
-   Đăng xuất, làm mới phiên đăng nhập.
-   Xóa tài khoản theo quy trình xác nhận.
-   Không lưu mật khẩu Google/Facebook.
-   Nếu người dùng đăng nhập bằng email khác nhau, không tự động gộp tài
    khoản chỉ dựa trên email chưa xác minh.

### FR-02 -- Hồ sơ người dùng

-   Xem và sửa tên hiển thị, ảnh đại diện, giới thiệu, thành phố, quốc
    gia.
-   Chọn trình độ: mới bắt đầu, cơ bản, trung cấp, nâng cao.
-   Chọn mục tiêu và phong cách Yoga quan tâm.
-   Thiết lập quyền riêng tư hồ sơ và nhật ký.
-   Không bắt buộc thu thập ngày sinh/giới tính nếu không cần thiết.

### FR-03 -- Thư viện Yoga

-   Danh sách tư thế, tìm kiếm và lọc.
-   Lọc theo trình độ, nhóm tư thế, phong cách và mục tiêu.
-   Trang chi tiết gồm tên Việt, tên Sanskrit (nếu có), hướng dẫn, hình
    ảnh/video, lưu ý an toàn, biến thể.
-   Đánh dấu yêu thích.
-   Chỉ nội dung đã duyệt mới xuất hiện trong thư viện công khai.

### FR-04 -- Bài học và chương trình

-   Danh sách khóa/chương trình theo mục tiêu và trình độ.
-   Chương trình gồm nhiều bài học có thứ tự.
-   Bài học có thể chứa văn bản, ảnh, video, danh sách tư thế và thời
    lượng gợi ý.
-   Người dùng có thể bắt đầu, tạm dừng và đánh dấu hoàn thành.
-   Lưu tiến độ theo người dùng.
-   Có thể tiếp tục từ bài học gần nhất.

### FR-05 -- Nhật ký luyện tập

-   Ghi ngày tập, thời lượng, loại hình, ghi chú và nguồn buổi tập.
-   Xem lịch sử theo ngày/tháng.
-   Tổng hợp thời lượng và số buổi.
-   Mặc định nhật ký là riêng tư.
-   Người dùng chủ động chọn chia sẻ nếu muốn.

### FR-06 -- Cộng đồng cơ bản

-   Tạo bài viết văn bản/hình ảnh.
-   Xem bảng tin.
-   Thích, bình luận, theo dõi người dùng.
-   Báo cáo và chặn tài khoản.
-   Có quyền riêng tư bài viết.
-   Phân trang bằng cursor.

### FR-07 -- Giáo viên

-   Hồ sơ giới thiệu, kinh nghiệm, phong cách, ngôn ngữ giảng dạy.
-   Gửi thông tin chứng chỉ để quản trị viên xác minh.
-   Đăng đề xuất nội dung học tập.
-   Chỉ nội dung được duyệt mới được xuất bản trong thư viện chính thức.

### FR-08 -- Chủ phòng tập

-   Tạo hồ sơ phòng tập cơ bản.
-   Quản lý thông tin giới thiệu, địa chỉ, ảnh và liên hệ.
-   Chưa triển khai lịch lớp, thanh toán hoặc quản lý nhân sự trong MVP.

### FR-09 -- Thông báo

-   Thông báo hoạt động liên quan đến tài khoản, bài viết, bình luận và
    nội dung học.
-   Cho phép bật/tắt từng nhóm thông báo.
-   Push notification Android qua Firebase Cloud Messaging.

### FR-10 -- Quản trị

-   Quản lý người dùng và trạng thái tài khoản.
-   Quản lý danh mục, phong cách, tư thế, bài học và chương trình Yoga.
-   Duyệt tư thế, bài học, chương trình, chứng chỉ giáo viên và hồ sơ
    phòng tập.
-   Xử lý báo cáo cộng đồng.
-   Lưu nhật ký hành động quản trị (`audit_logs`).
-   *Phạm vi MVP:* Thực hiện qua REST API + Swagger (có xác thực RBAC)
    và seed data; Web Admin riêng triển khai ở giai đoạn sau.

## 2.4. Yêu cầu phi chức năng

### Hiệu năng

-   API thông thường hướng tới p95 dưới 500 ms trong điều kiện tải mục
    tiêu đã thống nhất, không tính thời gian tải media.
-   Danh sách phải phân trang; không tải toàn bộ dữ liệu.
-   Ảnh được lưu trữ và phân phối qua Object Storage/CDN, không truyền
    qua database.
-   Video ở MVP sử dụng liên kết nhúng (YouTube/Vimeo) để tối ưu băng
    thông và chi phí; chưa hỗ trợ tải video offline.
-   Có cache cho danh mục và nội dung đọc nhiều.

### Khả dụng và mở rộng

-   Backend stateless để có thể tăng số instance.
-   Có backup database và kiểm tra khả năng khôi phục.
-   Có health check, log tập trung và giám sát lỗi.
-   Có môi trường development, staging và production tách biệt.

### Bảo mật

-   HTTPS bắt buộc.
-   Xác minh token OAuth ở backend.
-   RBAC và kiểm tra quyền sở hữu tài nguyên.
-   Rate limit, validation, chống spam.
-   Secrets không đưa vào mã nguồn.
-   Không ghi token, mật khẩu hoặc dữ liệu nhạy cảm vào log.

### Khả năng sử dụng

-   Giao diện tiếng Việt, dễ sử dụng với người mới.
-   Hỗ trợ cỡ chữ và khả năng tiếp cận cơ bản.
-   Trạng thái loading, empty, error và offline rõ ràng.
-   Có hướng dẫn an toàn trước các bài tập phù hợp.

### Tương thích

-   MVP tối ưu Android; hỗ trợ tối thiểu **Android 7.0 (API 24)** phù
    hợp với Flutter và các SDK xác thực/thông báo hiện hành.
-   API không phụ thuộc Android để tái sử dụng cho iOS.
-   Hỗ trợ múi giờ và định dạng ngày giờ Việt Nam.

## 2.5. Quy tắc nghiệp vụ

-   Một tài khoản có thể có nhiều vai trò.
-   Chỉ admin/biên tập viên được cấp quyền mới duyệt nội dung chính
    thức.
-   Nội dung bị từ chối không hiển thị trong thư viện.
-   Người dùng chỉ xem/sửa dữ liệu riêng tư của mình, trừ quyền quản trị
    hợp lệ.
-   Người dùng chỉ được đánh dấu hoàn thành bài học thuộc chương trình
    mà họ có quyền truy cập.
-   Nhật ký tập mặc định riêng tư.
-   Xóa tài khoản phải xử lý dữ liệu liên quan theo chính sách lưu trữ
    và nghĩa vụ pháp lý.
-   Nội dung cộng đồng không mặc nhiên là nội dung hướng dẫn chuyên môn
    đã xác minh.

## 2.6. Luồng người dùng chính

1.  Mở ứng dụng.
2.  Đăng nhập Google/Facebook.
3.  Chấp nhận điều khoản và chính sách quyền riêng tư.
4.  Hoàn thiện hồ sơ tối thiểu.
5.  Chọn trình độ, mục tiêu và sở thích.
6.  Xem đề xuất chương trình.
7.  Mở bài học và thực hành.
8.  Đánh dấu hoàn thành.
9.  Ghi nhật ký.
10. Theo dõi tiến độ và tham gia cộng đồng.

## 2.7. Tiêu chí nghiệm thu cấp cao

-   Người dùng có thể đăng nhập và đăng xuất ổn định.
-   Không thể truy cập dữ liệu riêng của người khác bằng cách đổi ID.
-   Nội dung chưa duyệt không xuất hiện trong thư viện.
-   Tiến độ học được lưu sau khi đóng/mở lại app.
-   Nhật ký riêng tư không xuất hiện trong bảng tin.
-   Người dùng có thể báo cáo/chặn tài khoản.
-   Có quy trình xóa tài khoản dễ tìm và thực hiện được.
-   Các luồng chính được kiểm thử trên thiết bị Android thực tế.
