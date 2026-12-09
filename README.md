# Yoga Community — Monorepo

Ứng dụng học Yoga kết hợp cộng đồng dành cho thị trường Việt Nam (Android trước, iOS sau).

## Cấu trúc thư mục

```text
.
├── Yoga_Community/        # Bộ tài liệu thiết kế Baseline v1.1
├── backend/               # NestJS + TypeScript + TypeORM + Swagger API (71 endpoints)
├── mobile/                # Flutter + Riverpod + GoRouter (Android minSdk 24)
├── infra/                 # Cấu hình Production (Nginx TLS + docker-compose.prod.yml)
├── scripts/               # Script DB local & Backup/Restore (.cmd và .ps1)
├── docs/release/          # Chính sách quyền riêng tư, Điều khoản UGC, Data Safety & Store Listing
├── docker-compose.yml     # Hạ tầng local Docker: PostgreSQL 16, Redis 7, MinIO
└── .github/workflows/     # CI pipeline (lint, test, build)
```

## Yêu cầu công cụ

- **Node.js** >= 22 và **npm** >= 10
- **PostgreSQL 16** (cài local hoặc chạy qua **Docker Desktop**)
- **Docker Desktop** (khuyến nghị để chạy đồng thời PostgreSQL, Redis, MinIO)
- **Flutter SDK** (stable) + **Android Studio / Android SDK (API 24+)** để chạy ứng dụng mobile

> **Lưu ý trên Windows PowerShell:** Nếu gặp lỗi `npm.ps1 cannot be loaded`, chạy `npm.cmd` hoặc cấp quyền bằng:
> ```powershell
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```

## Khởi chạy nhanh

### 1. Hạ tầng (Docker Compose)

```bash
cp .env.example .env
docker compose up -d
```

Hoặc nếu dùng **PostgreSQL 16 cài sẵn trên máy**, tạo database `yoga_community` và khai báo trong `backend/.env`.

### 2. Backend (NestJS + TypeORM)

```bash
cd backend
cp .env.example .env
npm install
npm run migration:run
npm run seed
npm run start:dev
```

- Health check: `http://localhost:3000/api/v1/health`
- Swagger UI (API Docs & Admin MVP): `http://localhost:3000/api/docs`

### 3. Mobile (Flutter)

```bash
cd mobile
# Lần đầu trên máy mới (sau khi cài Flutter SDK) để tạo bộ gradle/runner Android chuẩn:
flutter create . --platforms=android --org vn.yogacommunity --project-name yoga_community
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1
```

## Quy tắc nhánh (Branching)

- `main`: mã nguồn ổn định, sẵn sàng phát hành.
- `develop`: nhánh tích hợp cho từng giai đoạn.
- `feat/<tên-tính-năng>`, `fix/<tên-lỗi>`, `chore/<công-việc>`: nhánh làm việc ngắn hạn, merge qua Pull Request khi CI xanh.
