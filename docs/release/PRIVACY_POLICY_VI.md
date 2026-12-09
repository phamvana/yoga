# Chính sách quyền riêng tư — Yoga Community

**Hiệu lực từ:** Ngày phát hành bản Beta / Production  
**Đơn vị vận hành:** Đội ngũ Yoga Community (cập nhật tên pháp nhân & email liên hệ chính thức trước khi công bố)  
**Liên hệ bảo vệ dữ liệu cá nhân:** `privacy@yogacommunity.vn` *(thay bằng email thực tế của dự án)*

---

## 1. Dữ liệu chúng tôi thu thập

Chúng tôi chỉ thu thập dữ liệu tối thiểu cần thiết để vận hành ứng dụng học Yoga và cộng đồng:

1. **Thông tin tài khoản & xác thực:** Mã định danh từ nhà cung cấp đăng nhập (Google hoặc Facebook), tên hiển thị, ảnh đại diện và email (nếu được nhà cung cấp chia sẻ). **Chúng tôi không lưu mật khẩu Google/Facebook của bạn.**
2. **Thông tin hồ sơ tùy chọn:** Trình độ Yoga, mục tiêu luyện tập, phong cách quan tâm, giới thiệu ngắn và thành phố. Không bắt buộc cung cấp ngày sinh hay giới tính.
3. **Dữ liệu học tập & nhật ký luyện tập:** Tiến độ hoàn thành bài học, tư thế/chương trình đã lưu, ngày tập, thời lượng và ghi chú cá nhân. **Nhật ký luyện tập mặc định ở chế độ Riêng tư (`PRIVATE`).**
4. **Nội dung cộng đồng (UGC):** Bài viết, hình ảnh đính kèm, lượt thích, bình luận, danh sách theo dõi, chặn và báo cáo vi phạm do bạn chủ động tạo.
5. **Dữ liệu kỹ thuật & thiết bị:** Push token (Firebase Cloud Messaging) để gửi thông báo khi bạn bật, tên thiết bị, địa chỉ IP và thông tin phiên đăng nhập nhằm bảo vệ tài khoản.

## 2. Mục đích xử lý dữ liệu

- Xác thực đăng nhập, quản lý phiên và bảo vệ tài khoản trước truy cập trái phép.
- Cá nhân hóa gợi ý chương trình học và lưu tiến độ luyện tập qua nhiều thiết bị.
- Cung cấp tính năng cộng đồng, thông báo tương tác và kiểm duyệt nội dung vi phạm.
- Xác minh hồ sơ giáo viên (khi người dùng tự gửi chứng chỉ) và hồ sơ phòng tập.

## 3. Không bán dữ liệu & Không quảng cáo trong MVP

- Chúng tôi **không bán** dữ liệu cá nhân cho bên thứ ba.
- Phiên bản MVP không tích hợp SDK quảng cáo và không thu thập dữ liệu thanh toán.

## 4. Bên tiếp nhận dữ liệu (Nhà cung cấp hạ tầng)

Dữ liệu có thể được xử lý qua các nhà cung cấp hạ tầng tin cậy phục vụ trực tiếp tính năng ứng dụng:
- Google LLC / Meta Platforms (xác minh token đăng nhập OAuth).
- Firebase Cloud Messaging (gửi thông báo đẩy trên Android).
- Nhà cung cấp Object Storage / CDN (lưu trữ ảnh tải lên).

## 5. Thời gian lưu trữ & Quyền xóa tài khoản

- Dữ liệu tài khoản được lưu trong suốt thời gian bạn sử dụng ứng dụng.
- Bạn có thể thực hiện **Yêu cầu xóa tài khoản** ngay trong ứng dụng (**Cá nhân → Yêu cầu xóa tài khoản**, gọi `DELETE /api/v1/users/me`) hoặc gửi yêu cầu qua email hỗ trợ.
- Ngay khi xác nhận xóa: toàn bộ phiên đăng nhập bị thu hồi lập tức, token thiết bị và liên kết Google/Facebook bị gỡ, và thông tin định danh cá nhân (email, username, ảnh đại diện, tiểu sử) được ẩn danh/xóa theo chính sách lưu trữ và nghĩa vụ pháp lý hiện hành tại Việt Nam.
- Nhật ký kiểm toán bảo mật (`audit_logs`) và bản sao lưu mã hóa được giữ theo chu kỳ xoay vòng tối đa 30–90 ngày rồi tự động xóa.

## 6. Bảo mật dữ liệu

- Mọi kết nối giữa ứng dụng và máy chủ đều mã hóa bằng **HTTPS/TLS**.
- Refresh token lưu trên thiết bị trong bộ nhớ mã hóa (Android EncryptedSharedPreferences) và chỉ lưu bản băm (SHA-256) trên máy chủ.
- Cơ sở dữ liệu được cô lập trong mạng nội bộ, không mở công khai ra Internet.
