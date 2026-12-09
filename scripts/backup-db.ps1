param(
  [string]$DbHost = "localhost",
  [int]$DbPort = 5433,
  [string]$DbUser = "yoga_dev",
  [string]$DbName = "yoga_community",
  [string]$OutputDir = "E:\IT\yoga\.local-backups"
)

$pgBin = "C:\PostgreSQL\16\bin"
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = Join-Path $OutputDir "${DbName}_${timestamp}.dump"

if (-not $env:PGPASSWORD) {
  Write-Error "Vui long dat bien moi truong PGPASSWORD truoc khi chay backup."
  exit 1
}

& "$pgBin\pg_dump.exe" -h $DbHost -p $DbPort -U $DbUser -d $DbName -Fc -Z 6 -f $backupFile
if ($LASTEXITCODE -ne 0) {
  Write-Error "Backup that bai voi ma loi $LASTEXITCODE"
  exit $LASTEXITCODE
}

$size = (Get-Item $backupFile).Length
Write-Output ("Backup thanh cong: " + $backupFile + " (" + $size + " bytes)")
