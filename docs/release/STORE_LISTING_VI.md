# Chuẩn bị phát hành Google Play — Yoga Community (Android MVP)

## 1. Thông tin Store Listing (Tiếng Việt)

- **Tên ứng dụng:** `Yoga Community — Học Yoga & Cộng đồng`
- **Mô tả ngắn (<= 80 ký tự):**  
  `Học Yoga bài bản, theo dõi tiến độ mỗi ngày và kết nối cộng đồng yêu Yoga Việt.`
- **Mô tả chi tiết:**
  > Yoga Community đồng hành cùng bạn trên hành trình xây dựng thói quen tập Yoga an toàn, nhẹ nhàng và bền bỉ mỗi ngày.
  >
  > **Tính năng nổi bật:**
  > - **Thư viện tư thế Yoga chuẩn Việt hóa:** Tên tiếng Việt & Sanskrit, hướng dẫn từng bước, lợi ích và lưu ý an toàn đã được biên tập chuyên môn.
  > - **Chương trình học theo trình độ:** Lộ trình từ Mới bắt đầu đến Nâng cao, tự động lưu vị trí xem và tiếp tục bài học bất cứ lúc nào.
  > - **Nhật ký luyện tập riêng tư:** Ghi lại thời lượng, phong cách, cảm nhận sau mỗi buổi tập và xem tổng kết hằng tuần.
  > - **Cộng đồng Yoga tích cực:** Chia sẻ hành trình tập luyện, hỏi đáp, động viên lẫn nhau với công cụ bảo vệ quyền riêng tư, chặn và báo cáo vi phạm.
  > - **Khám phá Giáo viên & Phòng tập:** Tìm giáo viên có chứng chỉ đã xác minh và phòng tập Yoga theo khu vực.
  >
  > *Lưu ý: Nội dung trong ứng dụng nhằm hỗ trợ rèn luyện thể chất và thư giãn, không thay thế tư vấn hoặc điều trị y tế.*

- **Danh mục Google Play:** Health & Fitness (Sức khỏe & Thể hình)
- **Biểu tượng ứng dụng:** `mobile/assets/icon/app_icon.png` (sao chép từ `Biểu tượng thiền yoga bình minh pastel.png`).

## 2. Quy trình build bản phát hành Android (`.aab`)

Sau khi cài **Flutter SDK** và **Android Studio**:

```powershell
cd e:\IT\yoga\mobile
# 1. Tạo cấu hình Android runner (nếu chưa chạy)
flutter create . --platforms=android --org vn.yogacommunity --project-name yoga_community

# 2. Cài dependencies và sinh bộ Launcher Icon từ icon bình minh pastel
flutter pub get
dart run flutter_launcher_icons

# 3. Kiểm tra tĩnh và test widget
flutter analyze
flutter test

# 4. Build Android App Bundle (.aab) cho Google Play Internal Testing
flutter build appbundle --release --dart-define=API_BASE_URL=https://api.yogacommunity.vn/api/v1
```

## 3. Lộ trình phát hành khuyến nghị trên Google Play Console

1. **Internal Testing (1–3 ngày):** Cài thử trên 3–5 thiết bị Android thật (Android 7.0–15), kiểm tra đăng nhập Google/Facebook, lưu tiến độ khi đóng/mở app, nhật ký riêng tư, báo cáo/chặn và xóa tài khoản.
2. **Closed Testing (tối thiểu 14 ngày theo quy định tài khoản cá nhân Google Play mới):** Mời 12–20 người yêu Yoga thử nghiệm, thu thập phản hồi về nội dung tư thế và trải nghiệm UI tiếng Việt.
3. **Production Rollout:** Phát hành theo từng đợt (20% → 50% → 100%) đồng thời theo dõi health check, log lỗi và báo cáo cộng đồng.
