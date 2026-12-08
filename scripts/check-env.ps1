Write-Host "=== MRU-QuantaNova Environment Check ==="
foreach ($cmd in @("git", "node", "java", "mvn")) {
    $found = Get-Command $cmd -ErrorAction SilentlyContinue
    if ($found) {
        Write-Host "[OK] $cmd -> $($found.Source)"
    } else {
        Write-Host "[MISSING] $cmd not found on PATH"
    }
}
$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
if (Test-Path $mysqlExe) {
    Write-Host "[OK] mysql -> $mysqlExe"
} else {
    Write-Host "[MISSING] MySQL client not found"
}
