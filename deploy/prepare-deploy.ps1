$ErrorActionPreference = "Stop"

$deployDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$envPath = Join-Path $deployDir ".env"
$mediaDir = Join-Path $deployDir "media"
$backendRoot = "C:\Users\ulaso\source\repos\bitirme_projesi\bitirme_projesi"
$wwwroot = Join-Path $backendRoot "wwwroot"

function New-Secret([int]$bytes = 32) {
    $buffer = New-Object byte[] $bytes
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($buffer)
    return ([Convert]::ToBase64String($buffer) -replace "[+/=]", "x")
}

function Get-UserSecret([string]$name) {
    Push-Location $backendRoot
    try {
        $line = dotnet user-secrets list 2>$null |
            Where-Object { $_ -like "$name = *" } |
            Select-Object -First 1
    }
    finally {
        Pop-Location
    }

    if (-not $line) { return "" }
    return $line.Substring("$name = ".Length).Trim()
}

if (-not (Test-Path $envPath)) {
    $gemini = Get-UserSecret "Gemini:ApiKey"
    $lines = @(
        "DOMAIN=localhost"
        "PUBLIC_ORIGIN=https://localhost,https://127.0.0.1"
        "PUBLIC_URL=https://localhost"
        "CONTACT_EMAIL=iletisim@localhost"
        "POSTGRES_PASSWORD=$(New-Secret 24)"
        "JWT_KEY=$(New-Secret 36)"
        "ADMIN_SETUP_KEY=$(New-Secret 24)"
        "EMBED_KEY=$(New-Secret 24)"
        "EMBED_ENABLED=false"
        "GEMINI_API_KEY=$gemini"
        "SMTP_HOST=mailpit"
        "SMTP_PORT=1025"
        "SMTP_USER="
        "SMTP_PASSWORD="
        "SMTP_FROM=noreply@localhost"
        "SMTP_ENABLE_SSL=false"
        "MEDIA_DIR=./media"
        "FRONTEND_CONTEXT=.."
        "BACKEND_CONTEXT=../../../source/repos/bitirme_projesi/bitirme_projesi"
    )
    Set-Content -Path $envPath -Value $lines -Encoding utf8
    Write-Host "deploy/.env yazildi. Sirlar dosyada, ekrana basilmadi."
}
else {
    Write-Host "deploy/.env zaten var, sirlar korundu."
}

if (-not (Test-Path $wwwroot)) {
    throw "Kaynak wwwroot bulunamadi: $wwwroot"
}

New-Item -ItemType Directory -Force -Path $mediaDir | Out-Null
robocopy $wwwroot $mediaDir /E /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
if ($LASTEXITCODE -ge 8) {
    throw "Gorsel kopyasi basarisiz. robocopy kodu: $LASTEXITCODE"
}

$imageCount = (Get-ChildItem (Join-Path $mediaDir "images") -Recurse -File -ErrorAction SilentlyContinue | Measure-Object).Count
Write-Host "Gorseller deploy/media altina alindi. images dosya sayisi: $imageCount"
