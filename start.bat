@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "APP_URL=%~dp0index.html"

echo Starting Topoznak...

rem Edge from the programs folders
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --allow-file-access-from-files "%APP_URL%"
  goto :opened
)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --allow-file-access-from-files "%APP_URL%"
  goto :opened
)

rem Chrome from the programs folders
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --allow-file-access-from-files "%APP_URL%"
  goto :opened
)
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --allow-file-access-from-files "%APP_URL%"
  goto :opened
)

rem Browsers installed for the current user
if exist "%LocalAppData%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%LocalAppData%\Microsoft\Edge\Application\msedge.exe" --allow-file-access-from-files "%APP_URL%"
  goto :opened
)
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
  start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --allow-file-access-from-files "%APP_URL%"
  goto :opened
)

rem Python: a local server keeps IndexedDB photos and progress working
where python >nul 2>nul
if %errorlevel%==0 (
  start "Topoznak server" /min cmd /c python "%~dp0serve.py" 4173
  timeout /t 2 /nobreak >nul
  start "" "http://127.0.0.1:4173/"
  goto :opened
)

rem Last resort: the default browser
start "" "%APP_URL%"

:opened
echo Done. If the window did not open, start index.html from this folder.
timeout /t 4 /nobreak >nul
endlocal
