# Yoga Community Mobile (Flutter)

- **State Management:** Riverpod (`flutter_riverpod`)
- **Navigation:** GoRouter (`go_router`) với 4 tab chính (`Hôm nay`, `Học Yoga`, `Cộng đồng`, `Cá nhân`)
- **Networking:** Dio (`dio`) + `flutter_secure_storage`
- **Android mục tiêu:** `minSdk = 24` (Android 7.0+)

## Khởi chạy sau khi cài Flutter SDK & Android Studio

```bash
cd mobile
# Tạo các file cấu hình Android runner chuẩn nếu chưa có:
flutter create . --platforms=android --org vn.yogacommunity --project-name yoga_community

# Kiểm tra android/app/build.gradle(.kts) đảm bảo minSdk = 24
flutter pub get
flutter analyze
flutter test
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```
