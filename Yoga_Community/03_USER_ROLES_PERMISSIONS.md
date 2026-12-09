# 03. Vai trò và ma trận phân quyền

## 3.1. Nguyên tắc

-   Một user có thể có nhiều role.
-   Role biểu diễn nhóm quyền; quyền trên từng bản ghi còn phụ thuộc
    quyền sở hữu và phạm vi quản lý.
-   Không tin role do client gửi lên. Backend lấy quyền từ dữ liệu đã
    xác thực.
-   Admin không sử dụng chung tài khoản cá nhân với người dùng thông
    thường.
-   Tài khoản giáo viên/phòng tập cần quy trình xác minh riêng nếu được
    gắn nhãn đã xác minh.

## 3.2. Vai trò

  Role             Mô tả
  ---------------- -------------------------------
  USER             Người học/người tập Yoga
  TEACHER          Giáo viên Yoga
  STUDIO_OWNER     Chủ phòng tập
  CONTENT_EDITOR   Biên tập và duyệt nội dung
  MODERATOR        Kiểm duyệt nội dung cộng đồng
  ADMIN            Quản trị hệ thống

## 3.3. Ma trận quyền MVP

  ----------------------------------------------------------------------------------------
  Chức năng               USER    TEACHER   STUDIO_OWNER     EDITOR   MODERATOR      ADMIN
  ----------------- ---------- ---------- -------------- ---------- ----------- ----------
  Xem thư viện đã            ✓          ✓              ✓          ✓           ✓          ✓
  duyệt                                                                         

  Lưu bài học/tư             ✓          ✓              ✓          ✓           ✓          ✓
  thế                                                                           

  Ghi nhật ký cá             ✓          ✓              ✓          ✓           ✓          ✓
  nhân                                                                          

  Đăng bài cộng              ✓          ✓              ✓          ✓           ✓          ✓
  đồng                                                                          

  Bình                       ✓          ✓              ✓          ✓           ✓          ✓
  luận/thích/theo                                                               
  dõi                                                                           

  Tạo hồ sơ giáo                        ✓                                                ✓
  viên                                                                          

  Gửi nội dung học                      ✓                         ✓                      ✓
  để duyệt                                                                      

  Duyệt nội dung                                                  ✓                      ✓
  học                                                                           

  Tạo hồ sơ phòng                                      ✓                                 ✓
  tập                                                                           

  Xử lý báo cáo                                                               ✓          ✓
  cộng đồng                                                                     

  Quản lý vai trò                                                                        ✓

  Quản lý cấu hình                                                                       ✓
  hệ thống                                                                      
  ----------------------------------------------------------------------------------------

## 3.4. Quyền theo chủ sở hữu

-   Người dùng chỉ sửa hồ sơ, nhật ký và nội dung do mình tạo.
-   Giáo viên chỉ sửa hồ sơ và bản nháp nội dung của mình.
-   Giáo viên không tự xác minh chứng chỉ của mình.
-   Chủ phòng tập chỉ quản lý hồ sơ phòng tập mà họ sở hữu hoặc được ủy
    quyền.
-   Editor chỉ duyệt các loại nội dung được cấp quyền.
-   Moderator xử lý nội dung/báo cáo cộng đồng, không mặc nhiên có quyền
    đọc dữ liệu riêng tư không liên quan.
-   Admin có quyền cao nhất; hành động nhạy cảm phải được ghi audit log.

## 3.5. Trạng thái xác minh

Giáo viên: - NOT_SUBMITTED - PENDING - VERIFIED - REJECTED - SUSPENDED

Phòng tập: - DRAFT - PENDING - VERIFIED - REJECTED - SUSPENDED

Trạng thái xác minh không thay thế role. Một người có role TEACHER nhưng
chưa VERIFIED vẫn có thể có hồ sơ giáo viên, song không được hiển thị
huy hiệu xác minh.

## 3.6. Mô hình dữ liệu phân quyền

-   `roles`: danh mục role.
-   `user_roles`: quan hệ user-role.
-   Có thể bổ sung `permissions` và `role_permissions` khi số lượng
    quyền chi tiết tăng.
-   Có thể bổ sung bảng ủy quyền `resource_memberships` cho phòng tập và
    tổ chức ở giai đoạn sau.

## 3.7. Kiểm soát bắt buộc ở backend

Mỗi API phải kiểm tra: 1. Token hợp lệ. 2. Tài khoản còn hoạt động. 3.
Role phù hợp. 4. Người dùng có quyền trên tài nguyên cụ thể. 5. Trạng
thái nội dung cho phép thao tác. 6. Quy tắc giới hạn tần suất và chống
lạm dụng.
