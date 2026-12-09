-- Chạy bằng tài khoản superuser (postgres) trên PostgreSQL 16 local:
-- & "C:\PostgreSQL\16\bin\psql.exe" -U postgres -h localhost -f "e:\IT\yoga\backend\src\database\scripts\init-local-db.sql"

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'yoga_dev') THEN
    CREATE ROLE yoga_dev LOGIN PASSWORD 'yoga_dev_password';
  ELSE
    ALTER ROLE yoga_dev WITH LOGIN PASSWORD 'yoga_dev_password';
  END IF;
END
$$;

SELECT 'CREATE DATABASE yoga_community OWNER yoga_dev'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'yoga_community')\gexec
