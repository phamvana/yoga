@echo off
setlocal
set PGBIN=C:\PostgreSQL\16\bin
set OUTDIR=E:\IT\yoga\.local-backups
if not exist "%OUTDIR%" mkdir "%OUTDIR%"

if "%PGPASSWORD%"=="" (
  echo Vui long dat bien moi truong PGPASSWORD truoc khi chay backup.
  exit /b 1
)

for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set DT=%%I
set STAMP=%DT:~0,8%_%DT:~8,6%
set BACKUP_FILE=%OUTDIR%\yoga_community_%STAMP%.dump

"%PGBIN%\pg_dump.exe" -h localhost -p 5433 -U yoga_dev -d yoga_community -Fc -Z 6 -f "%BACKUP_FILE%"
if %ERRORLEVEL% NEQ 0 exit /b %ERRORLEVEL%
echo Backup thanh cong: %BACKUP_FILE%
