@echo off
setlocal
cd /d "%~dp0"

echo ========================================
echo   NEXORA - local CPU Scheduling Simulator
echo ========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js is not installed or not on PATH.
  echo Install Node.js 20.11 or newer and reopen this file.
  goto :error
)
node --version

set "PYTHON_EXE=%~dp0.venv\Scripts\python.exe"
if not exist "%PYTHON_EXE%" set "PYTHON_EXE=python"
"%PYTHON_EXE%" --version >nul 2>&1
if errorlevel 1 (
  echo ERROR: Python is not installed or not on PATH.
  echo Install Python 3.10 or newer, then run install_dependencies.bat once.
  goto :error
)
"%PYTHON_EXE%" -c "import fastapi, uvicorn" >nul 2>&1
if errorlevel 1 (
  echo ERROR: FastAPI/Uvicorn dependencies are missing.
  echo Double-click install_dependencies.bat once, then retry.
  goto :error
)

powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue) { exit 1 } else { exit 0 }" >nul 2>&1
if errorlevel 1 (
  echo ERROR: Port 8000 is already in use. Close the other service and try again.
  goto :error
)
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue) { exit 1 } else { exit 0 }" >nul 2>&1
if errorlevel 1 (
  echo ERROR: Port 5173 is already in use. Close the other service and try again.
  goto :error
)

echo Building the existing frontend...
call npm run build
if errorlevel 1 (
  echo ERROR: Frontend build failed. See the error above.
  goto :error
)

set "CORS_ORIGINS=http://localhost:8000,http://127.0.0.1:8000,http://localhost:5173,http://127.0.0.1:5173"
call start_backend.bat
if errorlevel 1 goto :error

echo Waiting for the FastAPI health check...
powershell -NoProfile -Command "$ok=$false; for($i=0;$i -lt 40;$i++){try{$r=Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 2;if($r.application -eq 'NEXORA'){$ok=$true;break}}catch{};Start-Sleep -Milliseconds 500};if($ok){exit 0}else{exit 1}"
if errorlevel 1 (
  echo ERROR: Backend did not become ready. Check the NEXORA Backend terminal.
  goto :error
)

call start_frontend.bat
if errorlevel 1 goto :error
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:5173"

echo.
echo NEXORA is running locally.
echo Application: http://127.0.0.1:5173
echo Backend API: http://127.0.0.1:8000
echo Health check: http://127.0.0.1:8000/api/health
echo Use stop_nexora.bat to stop both servers.
exit /b 0

:error
echo.
echo NEXORA could not start. Review the message above, then retry.
pause
exit /b 1
