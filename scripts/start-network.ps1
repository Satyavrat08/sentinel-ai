# Start SENTINEL AI accessible from all devices on your local network
# Usage: powershell -ExecutionPolicy Bypass -File scripts\start-network.ps1

$ErrorActionPreference = "Stop"
Set-Location "$PSScriptRoot\.."

function Get-LanIp {
    $ip = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
        Where-Object {
            $_.IPAddress -notmatch '^127\.' -and
            $_.IPAddress -notmatch '^169\.254\.' -and
            $_.PrefixOrigin -ne 'WellKnown'
        } |
        Select-Object -First 1 -ExpandProperty IPAddress

    if (-not $ip) {
        $ip = (Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null }).IPv4Address.IPAddress | Select-Object -First 1
    }
    return $ip
}

$lanIp = Get-LanIp
if (-not $lanIp) {
    Write-Host "Could not detect LAN IP. Using ipconfig to help:" -ForegroundColor Yellow
    ipconfig | Select-String "IPv4"
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  SENTINEL AI - Network Mode" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Your PC IP: $lanIp" -ForegroundColor Green
Write-Host ""
Write-Host "Open on THIS computer:" -ForegroundColor White
Write-Host "  http://localhost:3000" -ForegroundColor Yellow
Write-Host ""
Write-Host "Open on PHONE / TABLET / OTHER PC (same WiFi):" -ForegroundColor White
Write-Host "  http://${lanIp}:3000" -ForegroundColor Yellow
Write-Host ""
Write-Host "API (auto-detected by browser):" -ForegroundColor White
Write-Host "  http://${lanIp}:8000" -ForegroundColor Yellow
Write-Host ""
Write-Host "IMPORTANT:" -ForegroundColor Magenta
Write-Host "  - Phone must be on the SAME WiFi network" -ForegroundColor Gray
# Allow Windows Firewall (run once as Administrator if phones can't connect)
# New-NetFirewallRule -DisplayName "SENTINEL AI Frontend" -Direction Inbound -Port 3000 -Protocol TCP -Action Allow
# New-NetFirewallRule -DisplayName "SENTINEL AI Backend" -Direction Inbound -Port 8000 -Protocol TCP -Action Allow

Write-Host "If devices cannot connect, allow ports 3000 and 8000 in Windows Firewall." -ForegroundColor Gray
Write-Host ""

if (-not (Test-Path ".env")) {
    Write-Host "Creating .env from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
}

Write-Host "Starting Docker services..." -ForegroundColor Cyan
$composeCmd = "docker compose"
try { docker compose version | Out-Null } catch { $composeCmd = "docker-compose" }
Invoke-Expression "$composeCmd -f docker-compose.yml -f docker-compose.dev.yml up -d --build"

Write-Host ""
Write-Host "Waiting for services to start..." -ForegroundColor Gray
Start-Sleep -Seconds 8

Write-Host "Seeding sample data..." -ForegroundColor Cyan
$env:MONGODB_URL = "mongodb://localhost:27017"
$env:REDIS_URL = "redis://localhost:6379/0"
python scripts\seed_data.py --reset 2>$null

Write-Host ""
Write-Host "Done! Open http://${lanIp}:3000 on any device." -ForegroundColor Green
Write-Host "Login: admin@sentinel.ai / Admin@123" -ForegroundColor Gray
Write-Host ""
