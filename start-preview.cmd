@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  where python >nul 2>nul
  if errorlevel 1 (
    echo Python 3 is required to start this browser preview.
    pause
    exit /b 1
  )
  set "PYTHON=python"
) else (
  set "PYTHON=py -3"
)
start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://127.0.0.1:8795/graphics-review.html"
%PYTHON% -m http.server 8795 --bind 127.0.0.1
