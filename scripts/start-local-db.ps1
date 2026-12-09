$pgBin = "C:\PostgreSQL\16\bin"
$pgData = "E:\IT\yoga\.local-pgdata"
$pgLog = "E:\IT\yoga\.local-pg.log"

& "$pgBin\pg_ctl.exe" -D $pgData status | Out-Null
if ($LASTEXITCODE -eq 0) {
  Write-Output "PostgreSQL local (port 5433) da dang chay."
  exit 0
}

& "$pgBin\pg_ctl.exe" -D $pgData -l $pgLog -o "-p 5433 -h localhost" start
