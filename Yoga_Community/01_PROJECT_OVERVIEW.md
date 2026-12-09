# 01. Tổng quan dự án Yoga Community

## 1.1. Tầm nhìn

Yoga Community là ứng dụng di động giúp người Việt Nam học Yoga, xây
dựng thói quen luyện tập và kết nối với người tập, giáo viên, chuyên gia
và phòng tập. Về dài hạn, nền tảng hướng tới cộng đồng Yoga quốc tế.

## 1.2. Vấn đề cần giải quyết

-   Người mới bắt đầu khó tìm được lộ trình học có cấu trúc và nội dung
    đáng tin cậy.
-   Nội dung Yoga phân tán trên nhiều nền tảng, khó lưu lại tiến độ học
    tập.
-   Người tập thiếu công cụ ghi nhận quá trình và duy trì thói quen.
-   Giáo viên khó tổ chức nội dung chuyên môn và tiếp cận cộng đồng phù
    hợp.
-   Người dùng cần một nơi để hỏi đáp, chia sẻ và tìm cộng đồng Yoga.

## 1.3. Nhóm người dùng

1.  Người tập/người học Yoga: nhóm người dùng chính của MVP.
2.  Giáo viên Yoga: tạo hồ sơ chuyên môn và đóng góp nội dung học tập.
3.  Chủ phòng tập: có hồ sơ cơ bản; chức năng quản lý chuyên sâu để giai
    đoạn sau.
4.  Quản trị viên/biên tập viên: quản lý tài khoản, nội dung, báo cáo và
    danh mục.

Một tài khoản có thể có nhiều vai trò. Vai trò là quyền được cấp, không
phải loại tài khoản loại trừ lẫn nhau.

## 1.4. Mục tiêu MVP

-   Người dùng đăng ký/đăng nhập bằng Google hoặc Facebook.
-   Tạo và quản lý hồ sơ cá nhân.
-   Duyệt thư viện tư thế Yoga.
-   Xem nội dung hướng dẫn bằng văn bản, hình ảnh và video.
-   Tìm chương trình/lộ trình học theo trình độ và mục tiêu.
-   Lưu tư thế, bài học và chương trình yêu thích.
-   Ghi nhật ký luyện tập và theo dõi tiến độ.
-   Theo dõi giáo viên và nội dung cộng đồng cơ bản.
-   Có công cụ quản trị nội dung và báo cáo vi phạm.

## 1.5. Ngoài phạm vi MVP

-   Thu phí, gói Premium, quảng cáo và chia sẻ doanh thu.
-   Thanh toán trực tuyến và đặt lớp thương mại.
-   Livestream, gọi video và hội nghị trực tuyến.
-   Quản lý nhân sự, lịch làm việc, doanh thu phòng tập.
-   AI phân tích tư thế từ camera.
-   Mạng xã hội đa quốc gia hoàn chỉnh.
-   Bản iOS phát hành chính thức.

## 1.6. Nguyên tắc nội dung Yoga

-   Nội dung có nguồn gốc, tác giả/đơn vị biên tập và trạng thái duyệt.
-   Mỗi tư thế cần nêu mức độ, hướng dẫn, lưu ý an toàn và biến thể phù
    hợp nếu có.
-   Không tuyên bố chữa khỏi bệnh hoặc thay thế tư vấn y tế.
-   Nội dung do người dùng đăng phải được phân biệt với nội dung học tập
    đã kiểm duyệt.
-   Nội dung có thể được cập nhật, ngừng hiển thị hoặc lưu phiên bản.

## 1.7. Định hướng quốc tế

Dù MVP dùng tiếng Việt và tập trung Việt Nam, dữ liệu nên có: - Mã quốc
gia ISO 3166-1 alpha-2. - Ngôn ngữ theo mã BCP 47, ví dụ `vi`, `en`. -
Múi giờ IANA, ví dụ `Asia/Ho_Chi_Minh`. - Tiền tệ ISO 4217 khi phát
triển thanh toán. - Nội dung có cấu trúc hỗ trợ bản dịch ở giai đoạn
sau.

## 1.8. Chỉ số thành công đề xuất

-   Tỷ lệ hoàn tất onboarding.
-   Người dùng hoạt động hằng ngày/tuần.
-   Số buổi luyện tập được ghi nhận.
-   Tỷ lệ hoàn thành bài học/chương trình.
-   Tỷ lệ quay lại sau 7 và 30 ngày.
-   Số nội dung học tập được duyệt và mức độ sử dụng.
-   Tỷ lệ báo cáo nội dung được xử lý đúng hạn.

Các mục tiêu số cụ thể cần xác lập sau giai đoạn thử nghiệm người dùng.
