@echo off
setlocal
set "APP_DIR=%~dp0"
set "APP_URL=file:///%APP_DIR:\=/%index.html"

where msedge >nul 2>&1
if %ERRORLEVEL%==0 (
  start "" msedge --app="%APP_URL%"
  exit /b 0
)

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%"
  exit /b 0
)

if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%"
  exit /b 0
)

start "" "%APP_DIR%index.html"
endlocal
