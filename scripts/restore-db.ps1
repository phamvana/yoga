param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [string]$DbHost = "localhost",
  [int]$DbPort = 5433,
  [string]$DbUser = "yoga_dev",
  [string]$TargetDb = "yoga_community_restore_test"
)

$pgBin = "C:\PostgreSQL\16\bin"

if (-not (Test-Path $BackupFile)) {
  Write-Error "Khong tim thay file backup: $BackupFile"
  exit 1
}

if (-not $env:PGPASSWORD) {
  Write-Error "Vui long dat bien moi truong PGPASSWORD truoc khi chay restore."
  exit 1
}

& "$pgBin\pg_restore.exe" -h $DbHost -p $DbPort -U $DbUser -d $TargetDb --clean --if-exists --no-owner $BackupFile
if ($LASTEXITCODE -ne 0) {
  Write-Error "Restore that bai voi ma loi $LASTEXITCODE"
  exit $LASTEXITCODE
}

Write-Output ("Restore thanh cong vao database: " + $TargetDb)
