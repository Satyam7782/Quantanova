param(
    [string]$DbHost = $env:DB_HOST,
    [string]$DbPort = $env:DB_PORT,
    [string]$DbName = $env:DB_NAME,
    [string]$DbUser = $env:DB_USERNAME,
    [string]$OutDir = ".\backups"
)

if (-not $DbHost) { $DbHost = "localhost" }
if (-not $DbPort) { $DbPort = "3306" }
if (-not $DbName) { $DbName = "quantanova_db" }
if (-not $DbUser) { throw "Set DB_USERNAME or pass -DbUser before running backup." }

$mysqlDump = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe"
if (-not (Test-Path $mysqlDump)) { $mysqlDump = "mysqldump" }

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $OutDir "$DbName`_$timestamp.sql"

Write-Host "Creating backup of $DbName at $outFile ..."
if ($env:MYSQL_PWD) {
    & $mysqlDump -h $DbHost -P $DbPort -u $DbUser --single-transaction --routines --triggers "--result-file=$outFile" $DbName
} else {
    & $mysqlDump -h $DbHost -P $DbPort -u $DbUser -p --single-transaction --routines --triggers "--result-file=$outFile" $DbName
}
if ($LASTEXITCODE -ne 0) { throw "Backup failed with exit code $LASTEXITCODE" }
Write-Host "Backup complete."
