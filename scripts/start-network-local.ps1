# Local dev without Docker — accessible from all devices on your network
# Terminal 1: backend
# Terminal 2: frontend
# Usage: powershell -ExecutionPolicy Bypass -File scripts\start-network-local.ps1

$ErrorActionPreference = "Stop"
Set-Location "$PSScriptRoot\.."

function Get-LanIp {
    Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress -notmatch '^127\.' -and $_.IPAddress -notmatch '^169\.254\.' } |
        Select-Object -First 1 -ExpandProperty IPAddress
}

$lanIp = Get-LanIp

Write-Host ""
Write-Host "SENTINEL AI - Local Network Dev Mode" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "LAN IP: $lanIp" -ForegroundColor Green
Write-Host ""
Write-Host "Run these in TWO separate terminals:" -ForegroundColor White
Write-Host ""
Write-Host "Terminal 1 (Backend):" -ForegroundColor Yellow
Write-Host '  cd backend' -ForegroundColor Gray
Write-Host '  .\venv\Scripts\Activate.ps1' -ForegroundColor Gray
Write-Host '  uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload' -ForegroundColor Gray
Write-Host ""
Write-Host "Terminal 2 (Frontend):" -ForegroundColor Yellow
Write-Host '  cd frontend' -ForegroundColor Gray
Write-Host '  npm run dev' -ForegroundColor Gray
Write-Host ""
Write-Host "Also start MongoDB + Redis:" -ForegroundColor Yellow
Write-Host '  docker-compose up -d mongodb redis' -ForegroundColor Gray
Write-Host ""
Write-Host "Access from any device on same WiFi:" -ForegroundColor White
Write-Host "  http://${lanIp}:3000" -ForegroundColor Green
Write-Host ""

# Optionally start mongo/redis only
$start = Read-Host "Start MongoDB + Redis now? (y/n)"
if ($start -eq 'y') {
    docker-compose up -d mongodb redis
    Write-Host "MongoDB and Redis started." -ForegroundColor Green
}
