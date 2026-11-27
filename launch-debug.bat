@echo off
setlocal
cd /d "%~dp0"

where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 or later was not found.
  echo Install Node.js, then double-click this file again.
  pause
  exit /b 1
)

node.exe -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)"
if errorlevel 1 (
  echo This app needs Node.js 20 or later.
  node.exe --version
  pause
  exit /b 1
)

if not exist "node_modules\psn-api\package.json" (
  echo Restoring the locked PlayStation client dependency...
  call npm.cmd ci
  if errorlevel 1 (
    echo Dependency installation failed. Check your internet connection and retry.
    pause
    exit /b 1
  )
)

echo Starting PlayStation Playtime. The local address will appear below.
node.exe src\server.mjs
set "APP_EXIT=%ERRORLEVEL%"
if not "%APP_EXIT%"=="0" (
  echo The app stopped with an error. Check the message above, then try launch.vbs again.
) else (
  echo PlayStation Playtime has stopped.
)
pause
exit /b %APP_EXIT%
