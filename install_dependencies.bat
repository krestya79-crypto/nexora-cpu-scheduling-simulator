@echo off
setlocal
cd /d "%~dp0"

echo ========================================
echo   NEXORA - install local dependencies
echo ========================================

where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js is not installed or not on PATH.
  echo Install Node.js 20.11 or newer, then reopen this window.
  pause
  exit /b 1
)

set "PY_LAUNCHER=python"
where py >nul 2>&1 && set "PY_LAUNCHER=py -3"
if not exist ".venv\Scripts\python.exe" (
  echo Creating the local Python environment...
  %PY_LAUNCHER% -m venv .venv
  if errorlevel 1 goto :python_error
)

echo Installing the backend and test dependencies into .venv...
"%~dp0.venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto :python_error

echo.
echo Dependencies installed. After this step, day-to-day local runs do not need internet.
pause
exit /b 0

:python_error
echo ERROR: Dependency installation failed. Check the Python installation and internet connection.
pause
exit /b 1
