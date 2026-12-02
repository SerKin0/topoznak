@echo off
setlocal EnableExtensions
cd /d "%~dp0"

rem Opens Topoznak in a local server, so browser storage works normally.
rem Needs Python. If Python is missing, use start.bat instead.

set "PORT=4173"
set "BAT=%~dp0start.bat"

where python >nul 2>nul
if not %errorlevel%==0 (
  echo Python not found. Opening the app directly in a browser.
  call "%BAT%"
  exit /b
)

echo Starting Topoznak on http://127.0.0.1:%PORT%/
start "Topoznak server" /min cmd /c python "%~dp0serve.py" %PORT%
timeout /t 2 /nobreak >nul

if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "http://127.0.0.1:%PORT%/"
) else (
  start "" "http://127.0.0.1:%PORT%/"
)

echo Server window is minimised in the taskbar. Close it to stop the app.
timeout /t 4 /nobreak >nul
endlocal
