@echo off
setlocal
echo ============================================================
echo   Yoga Community - Khoi dong Backend cho dien thoai Android
echo ============================================================
call "E:\IT\yoga\scripts\start-local-db.cmd"
if %ERRORLEVEL% NEQ 0 exit /b %ERRORLEVEL%

echo.
echo API san sang tren:
echo   - May tinh (local):  http://localhost:3000/api/v1
echo   - Swagger UI:        http://localhost:3000/api/docs
echo   - Mang Wi-Fi (LAN):  http://192.168.1.59:3000/api/v1
echo   - Tailscale:         http://100.91.38.61:3000/api/v1
echo.
echo Luu y: Neu dien thoai khong ket noi duoc qua Wi-Fi, hay mo cong 3000 tren Windows Firewall.
echo.

cd /d "E:\IT\yoga\backend"
call npm.cmd run start:dev
