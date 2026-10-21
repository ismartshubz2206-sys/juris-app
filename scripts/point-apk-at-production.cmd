@echo off
rem JURIS - repoint the Android APK at the permanent production URL and rebuild it.
rem Usage: scripts\point-apk-at-production.cmd https://<project>.vercel.app
setlocal
if "%~1"=="" (
  echo Usage: scripts\point-apk-at-production.cmd https://juris-xxx.vercel.app
  exit /b 1
)
call node "%~dp0point-apk-at-production.mjs" %* || exit /b 1
call "%~dp0build-apk.cmd" || exit /b 1
echo.
echo   APK updated: android-output\JURIS-debug.apk now points at %~1
echo   (On an already-installed phone you can also just use the gear icon and
echo    paste the address - no rebuild needed.)
