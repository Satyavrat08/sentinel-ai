# Start SENTINEL AI locally (Windows) — Docker + seed data
# Usage: powershell -ExecutionPolicy Bypass -File scripts\start.ps1

$ErrorActionPreference = "Stop"
Set-Location "$PSScriptRoot\.."

Write-Host ""
Write-Host "SENTINEL AI — Local Start" -ForegroundColor Cyan
Write-Host "=========================" -ForegroundColor Cyan
Write-Host ""

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Docker is not installed or not in PATH. Install Docker Desktop first." -ForegroundColor Red
    Write-Host "Manual setup: see README.md -> Local Development" -ForegroundColor Yellow
    exit 1
}

if (-not (Test-Path ".env")) {
    Write-Host "Creating .env from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
}

Write-Host "Building and starting containers (MongoDB, Redis, API, Worker, Frontend)..." -ForegroundColor Cyan

$composeCmd = "docker compose"
try {
    docker compose version | Out-Null
} catch {
    $composeCmd = "docker-compose"
}

Invoke-Expression "$composeCmd -f docker-compose.yml -f docker-compose.dev.yml up -d --build"

Write-Host "Waiting for backend health check..." -ForegroundColor Gray
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 2
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:8000/health" -UseBasicParsing -TimeoutSec 3
        if ($r.StatusCode -eq 200) { $ready = $true; break }
    } catch { }
}
if (-not $ready) {
    Write-Host "Backend not ready yet — check: docker compose logs backend" -ForegroundColor Yellow
}

Write-Host "Seeding sample data..." -ForegroundColor Cyan
$env:MONGODB_URL = "mongodb://localhost:27017"
$env:REDIS_URL = "redis://localhost:6379/0"
python scripts\seed_data.py --reset 2>$null

Write-Host ""
Write-Host "Ready!" -ForegroundColor Green
Write-Host "  Frontend:  http://localhost:3000" -ForegroundColor Yellow
Write-Host "  API docs:  http://localhost:8000/docs" -ForegroundColor Yellow
Write-Host "  Health:    http://localhost:8000/health" -ForegroundColor Yellow
Write-Host ""
Write-Host "Login: admin@sentinel.ai / Admin@123" -ForegroundColor Gray
Write-Host "Stop:  docker compose down" -ForegroundColor Gray
Write-Host ""
