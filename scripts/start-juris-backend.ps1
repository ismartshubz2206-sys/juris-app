# JURIS — LEGACY self-hosting fallback (production server + HTTPS tunnel).
#
# NOTE: the final APK (JURIS-debugv2) connects automatically to the permanent
# Vercel deployment and has NO in-app address entry. This script is kept only
# for the OLD v1 APK, which allowed pasting a tunnel address. It starts
# (if needed):
#   1. the JURIS production server on http://127.0.0.1:3000, and
#   2. an HTTPS tunnel (https://...trycloudflare.com).
#
# Run:  scripts\start-juris-backend.cmd   (double-click works too)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$cf = Join-Path $root '.build-info\downloads\cloudflared.exe'

if (-not (Test-Path (Join-Path $root '.next\standalone\server.js'))) {
  Write-Host 'No standalone build found (.next\standalone\server.js).' -ForegroundColor Red
  Write-Host 'Build it first:  npm run build:standalone'
  Read-Host 'Press Enter to close'
  exit 1
}

# Load the server-side environment from .env (Neon URLs + Gemini), never
# overriding whatever is already set in this session.
Get-Content (Join-Path $root '.env') | ForEach-Object {
  if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$' -and $_ -notmatch '^\s*#') {
    [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2].Trim(), 'Process')
  }
}

# ---- 1) Next.js production server -------------------------------------------------
$running = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($running) {
  Write-Host 'JURIS server already running on port 3000.'
} else {
  if (-not $env:DATABASE_URL) {
    Write-Host 'DATABASE_URL is not set in .env (Neon PostgreSQL). See DEPLOYMENT.md.' -ForegroundColor Red
    Read-Host 'Press Enter to close'
    exit 1
  }
  $env:PORT = '3000'
  $env:HOSTNAME = '127.0.0.1'
  Start-Process -FilePath 'node' -ArgumentList '.next\standalone\server.js' `
    -WorkingDirectory (Join-Path $root '.next\standalone') -WindowStyle Hidden
  Start-Sleep -Seconds 2
  Write-Host 'JURIS server started on http://127.0.0.1:3000'
}

# ---- 2) HTTPS tunnel ----------------------------------------------------------------
$existing = Get-Process cloudflared -ErrorAction SilentlyContinue
if ($existing) {
  Write-Host ''
  Write-Host 'cloudflared is already running - the previous address is still active.' -ForegroundColor Yellow
  Write-Host 'If the phone cannot connect, close cloudflared and run this script again.'
} else {
  if (-not (Test-Path $cf)) {
    Write-Host "cloudflared.exe not found at $cf" -ForegroundColor Red
    Write-Host 'Download it from https://github.com/cloudflare/cloudflared/releases'
    Read-Host 'Press Enter to close'
    exit 1
  }
  $log = Join-Path $root '.build-info\cloudflared-current.log'
  Remove-Item $log -ErrorAction SilentlyContinue
  Start-Process -FilePath $cf `
    -ArgumentList 'tunnel','--url','http://127.0.0.1:3000','--no-autoupdate','--logfile',$log `
    -WindowStyle Hidden

  $url = $null
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Path $log) {
      $m = Select-String -Path $log -Pattern 'https://[-a-z0-9]+\.trycloudflare\.com' -ErrorAction SilentlyContinue |
        Select-Object -First 1
      if ($m) { $url = $m.Matches[0].Value; break }
    }
  }

  Write-Host ''
  if ($url) {
    Write-Host "  JURIS is live at:  $url" -ForegroundColor Magenta
    Write-Host ''
    Write-Host '  (Legacy v1 APK only: paste this address in the old connector settings.)'
    Write-Host '  (The final APK connects automatically to the Vercel deployment.)'
    $url | Set-Content -Encoding ascii (Join-Path $root 'mobile\www\backend-latest.txt')
  } else {
    Write-Host 'Could not read the tunnel address - check .build-info\cloudflared-current.log' -ForegroundColor Red
  }
}

Write-Host ''
Write-Host 'Keep this computer on and connected while studying. Press Enter to close this window;'
Write-Host 'the server and the tunnel keep running in the background.'
Read-Host | Out-Null
