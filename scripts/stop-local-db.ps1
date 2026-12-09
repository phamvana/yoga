$pgBin = "C:\PostgreSQL\16\bin"
$pgData = "E:\IT\yoga\.local-pgdata"
& "$pgBin\pg_ctl.exe" -D $pgData stop -m fast
