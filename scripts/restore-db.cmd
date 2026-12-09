@echo off
setlocal
set PGBIN=C:\PostgreSQL\16\bin
set BACKUP_FILE=%~1
set TARGET_DB=%~2
if "%TARGET_DB%"=="" set TARGET_DB=yoga_community_restore_test

if "%BACKUP_FILE%"=="" (
  echo Cach dung: restore-db.cmd ^<duong-dan-file.dump^> [ten-db-dich]
  exit /b 1
)
if "%PGPASSWORD%"=="" (
  echo Vui long dat bien moi truong PGPASSWORD truoc khi chay restore.
  exit /b 1
)

"%PGBIN%\pg_restore.exe" -h localhost -p 5433 -U yoga_dev -d "%TARGET_DB%" --clean --if-exists --no-owner "%BACKUP_FILE%"
if %ERRORLEVEL% NEQ 0 exit /b %ERRORLEVEL%
echo Restore thanh cong vao database: %TARGET_DB%
