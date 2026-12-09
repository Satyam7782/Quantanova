param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile,

    [string]$DbHost = "127.0.0.1",
    [int]$Port = 3306,
    [Parameter(Mandatory = $true)]
    [string]$TargetDatabase,

    [string]$User = $env:DB_USERNAME,

    [switch]$ConfirmRestore
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupFile)) {
    Write-Error "Backup file not found: $BackupFile"
    exit 1
}

if (-not $ConfirmRestore) {
    Write-Error "Refusing to restore without -ConfirmRestore. NEVER run unapproved restores against production databases."
    exit 1
}

$mysqlCli = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
if (-not (Test-Path $mysqlCli)) { $mysqlCli = "mysql" }

if (-not $User) {
    $User = Read-Host "MySQL username"
}

$setPwdLocally = $false
if (-not $env:MYSQL_PWD) {
    $securePassword = Read-Host "MySQL password for $User" -AsSecureString
    $plainPassword = [System.Runtime.InteropServices]::PtrToStringAuto(
        [System.Runtime.InteropServices]::SecureStringToBSTR($securePassword)
    )
    $env:MYSQL_PWD = $plainPassword
    $setPwdLocally = $true
}

try {
    $createSql = "CREATE DATABASE IF NOT EXISTS ``" + $TargetDatabase + "`` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    & $mysqlCli -h $DbHost -P $Port -u $User -e $createSql
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Unable to prepare target database $TargetDatabase."
        exit $LASTEXITCODE
    }

    Get-Content -Path $BackupFile -Raw | & $mysqlCli -h $DbHost -P $Port -u $User $TargetDatabase
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Database restore failed."
        exit $LASTEXITCODE
    }
    Write-Host "Restore completed safely into database '$TargetDatabase' from $BackupFile"
}
finally {
    if ($setPwdLocally) {
        Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
    }
}
