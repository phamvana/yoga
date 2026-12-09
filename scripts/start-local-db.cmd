@echo off
setlocal
set PGBIN=C:\PostgreSQL\16\bin
set PGDATA=E:\IT\yoga\.local-pgdata
set PGLOG=E:\IT\yoga\.local-pg.log

"%PGBIN%\pg_ctl.exe" -D "%PGDATA%" status >nul 2>&1
if %ERRORLEVEL%==0 (
  echo PostgreSQL local (port 5433) da dang chay.
  exit /b 0
)
"%PGBIN%\pg_ctl.exe" -D "%PGDATA%" -l "%PGLOG%" start
