@echo off
rem JURIS - one-command debug APK rebuild
rem Uses the JDK and Android SDK bootstrapped under .build-info\ (no system install needed).
setlocal
cd /d "%~dp0.."

set "JAVA_HOME="
for /d %%d in (".build-info\jdk21\jdk-*") do set "JAVA_HOME=%%~fd"
if not defined JAVA_HOME (
  echo JDK not found under .build-info\jdk21 - run the bootstrap or install a JDK 17+.
  exit /b 1
)
set "PATH=%JAVA_HOME%\bin;%PATH%"
set "ANDROID_HOME=%CD%\.build-info\android-sdk"
if not exist "%ANDROID_HOME%\platforms\android-36" (
  echo Android SDK not found under %ANDROID_HOME% - see android-output\README-INSTALL.md.
  exit /b 1
)

call npx cap sync android || goto :err
pushd android
call gradlew.bat assembleDebug || (popd & goto :err)
popd

if not exist "android\app\build\outputs\apk\debug\app-debug.apk" goto :err
if not exist android-output mkdir android-output
copy /y "android\app\build\outputs\apk\debug\app-debug.apk" "android-output\JURIS-debug.apk" >nul || goto :err

echo.
echo   APK ready: android-output\JURIS-debug.apk
echo   (If mobile\www\backend.json changed, the new address is baked in.)
exit /b 0

:err
echo Build failed - see the messages above.
exit /b 1
