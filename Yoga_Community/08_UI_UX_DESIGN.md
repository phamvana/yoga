# 08. UI/UX Design -- Android MVP

## 8.1. Nguyên tắc thiết kế

-   Tiếng Việt là ngôn ngữ mặc định.
-   Giao diện nhẹ nhàng, gần gũi, tạo cảm giác thư giãn.
-   Ưu tiên nội dung học, hình ảnh minh họa rõ và video dễ xem.
-   Không gây áp lực thành tích hoặc tạo cảm giác cạnh tranh tiêu cực.
-   Nút thao tác chính rõ ràng, chữ dễ đọc.
-   Có trạng thái loading, lỗi, chưa có dữ liệu và mất kết nối.

## 8.2. Thanh điều hướng chính (4 tab)

Bốn mục:

1.  **Hôm nay**
2.  **Học Yoga** (tích hợp tìm kiếm tư thế, chương trình và giáo viên hướng dẫn)
3.  **Cộng đồng** (tích hợp bảng tin và mục tìm kiếm giáo viên / phòng tập)
4.  **Cá nhân**

Nút ghi nhật ký đặt trong màn hình **Hôm nay** hoặc thao tác nổi, giữ
thanh điều hướng tối giản, không quá tải.

## 8.3. Màn hình

### A. Onboarding

-   Giới thiệu giá trị ứng dụng.
-   Đăng nhập Google/Facebook.
-   Điều khoản và quyền riêng tư.
-   Chọn trình độ, mục tiêu và sở thích.
-   Không hỏi quá nhiều thông tin cá nhân ngay từ đầu.

### B. Hôm nay

-   Chào người dùng.
-   Tiếp tục bài học đang học.
-   Gợi ý buổi tập.
-   Tóm tắt số buổi/thời lượng tuần.
-   Nội dung mới từ giáo viên.

### C. Học Yoga

-   Tìm kiếm tổng hợp (tư thế, chương trình, giáo viên).
-   Danh mục tư thế.
-   Phong cách Yoga.
-   Chương trình theo trình độ.
-   Bộ lọc mục tiêu/thời lượng.
-   Lối tắt xem danh sách giáo viên tiêu biểu.

### D. Chi tiết tư thế

-   Tên tiếng Việt và Sanskrit.
-   Hình ảnh/video.
-   Hướng dẫn từng bước.
-   Lưu ý an toàn.
-   Biến thể và mức độ.
-   Tư thế liên quan.
-   Nút lưu yêu thích.

### E. Chi tiết chương trình

-   Mục tiêu.
-   Trình độ.
-   Thời lượng dự kiến.
-   Danh sách bài học.
-   Tiến độ.
-   Nút bắt đầu/tiếp tục.

### F. Trình phát bài học

-   Trình phát video nhúng (YouTube/Vimeo ở MVP) hoặc nội dung hướng dẫn
    bằng văn bản/ảnh.
-   Tiến độ bài.
-   Danh sách tư thế.
-   Lưu vị trí xem.
-   Đánh dấu hoàn thành.
-   Cảnh báo an toàn phù hợp.

### G. Nhật ký

-   Ghi thời lượng.
-   Ngày tập.
-   Phong cách.
-   Ghi chú.
-   Chế độ riêng tư/chia sẻ.
-   Lịch sử và thống kê.

### H. Cộng đồng

-   Bài viết.
-   Hình ảnh.
-   Thích/bình luận.
-   Theo dõi.
-   Báo cáo/chặn.
-   Mục tìm kiếm Giáo viên & Phòng tập theo khu vực (triển khai ở Giai đoạn 6).

### I. Hồ sơ

-   Thông tin cá nhân.
-   Trình độ và mục tiêu.
-   Lịch sử học.
-   Nhật ký.
-   Nội dung đã lưu.
-   Cài đặt tài khoản và quyền riêng tư.

## 8.4. Luồng học chính

``` mermaid
flowchart TD
    A[Trang Hôm nay] --> B[Học Yoga]
    B --> C[Chọn trình độ/mục tiêu]
    C --> D[Danh sách chương trình]
    D --> E[Chi tiết chương trình]
    E --> F[Bắt đầu học]
    F --> G[Mở bài học]
    G --> H[Xem hướng dẫn và thực hành]
    H --> I[Đánh dấu hoàn thành]
    I --> J[Cập nhật tiến độ]
    J --> K[Ghi nhật ký]
    K --> L[Tiếp tục bài tiếp theo]
```

## 8.5. Hệ thống thiết kế

-   Màu chủ đạo: xanh lá dịu / xanh ngọc kết hợp sắc pastel bình minh ấm
    áp đồng bộ với biểu tượng ứng dụng; màu nền sáng trung tính.
-   Typography: hỗ trợ đầy đủ dấu tiếng Việt.
-   Component: button, card, chip trình độ, progress bar, media card,
    empty state, dialog xác nhận.
-   Hình ảnh phải có quyền sử dụng.
-   Video có thumbnail, phụ đề khi có thể và điều khiển phát rõ ràng.

## 8.6. Accessibility

-   Hỗ trợ font scale.
-   Độ tương phản đạt mức phù hợp.
-   Nội dung ảnh có mô tả thay thế.
-   Không dùng màu sắc làm tín hiệu duy nhất.
-   Nút có vùng chạm đủ lớn.
-   Video có phụ đề khi nguồn nội dung cung cấp.

## 8.7. Analytics UX

Theo dõi các sự kiện tối thiểu: - `onboarding_completed` -
`program_viewed` - `program_enrolled` - `lesson_started` -
`lesson_completed` - `practice_log_created` - `pose_saved` -
`report_submitted`

Không gửi nội dung ghi chú riêng tư hoặc thông tin nhạy cảm vào
analytics.
