param(
    [string]$BackupRoot = (Join-Path $env:USERPROFILE "OzgunShopBackups"),
    [int]$KeepDays = 7
)

$ErrorActionPreference = "Stop"

function Get-LocalConnectionString {
    $project = "C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi"
    Push-Location $project
    try {
        $lines = dotnet user-secrets list 2>$null
    }
    finally {
        Pop-Location
    }

    $line = $lines | Where-Object { $_ -like "ConnectionStrings:DefaultConnection = *" } | Select-Object -First 1
    if (-not $line) {
        throw "Yerel bağlantı dizesi user secrets içinde bulunamadı."
    }

    return $line.Substring("ConnectionStrings:DefaultConnection = ".Length).Trim()
}

function Get-ConnectionPart([string]$connection, [string]$key) {
    foreach ($part in $connection.Split(";")) {
        $pair = $part.Split("=", 2)
        if ($pair.Count -eq 2 -and $pair[0].Trim() -ieq $key) {
            return $pair[1].Trim()
        }
    }
    return $null
}

function Find-PgDump {
    $command = Get-Command pg_dump -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }

    $candidates = @(
        "C:\Program Files\PostgreSQL\16\bin\pg_dump.exe",
        "C:\Program Files\PostgreSQL\15\bin\pg_dump.exe",
        "C:\Program Files\PostgreSQL\14\bin\pg_dump.exe"
    )
    foreach ($candidate in $candidates) {
        if (Test-Path $candidate) { return $candidate }
    }

    throw "pg_dump bulunamadı."
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$target = Join-Path $BackupRoot $stamp
New-Item -ItemType Directory -Force -Path $target | Out-Null

$connection = Get-LocalConnectionString
$hostName = Get-ConnectionPart $connection "Host"
$port = Get-ConnectionPart $connection "Port"
$database = Get-ConnectionPart $connection "Database"
$username = Get-ConnectionPart $connection "Username"
$password = Get-ConnectionPart $connection "Password"

if (-not $hostName -or -not $database -or -not $username -or -not $password) {
    throw "Bağlantı dizesi eksik."
}

$pgDump = Find-PgDump
$dumpFile = Join-Path $target "bitirme_projesi.dump"
$env:PGPASSWORD = $password
try {
    & $pgDump -h $hostName -p $(if ($port) { $port } else { "5432" }) -U $username -d $database -F c -f $dumpFile
    if ($LASTEXITCODE -ne 0) {
        throw "pg_dump başarısız oldu."
    }
}
finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

$mediaRoot = "C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi\wwwroot"
$mediaTarget = Join-Path $target "wwwroot"
New-Item -ItemType Directory -Force -Path $mediaTarget | Out-Null
foreach ($folder in @("images", "slider-images")) {
    $source = Join-Path $mediaRoot $folder
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination (Join-Path $mediaTarget $folder) -Recurse -Force
    }
}

Get-ChildItem $BackupRoot -Directory |
    Where-Object { $_.CreationTime -lt (Get-Date).AddDays(-$KeepDays) } |
    Remove-Item -Recurse -Force

Write-Output "Yedek alındı: $target"
