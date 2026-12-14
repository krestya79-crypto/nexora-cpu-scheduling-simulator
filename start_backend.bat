@echo off
setlocal
cd /d "%~dp0"

set "PYTHON_EXE=%~dp0.venv\Scripts\python.exe"
if not exist "%PYTHON_EXE%" set "PYTHON_EXE=python"

"%PYTHON_EXE%" -c "import fastapi, uvicorn" >nul 2>&1
if errorlevel 1 (
  echo ERROR: FastAPI or Uvicorn is missing.
  echo Run install_dependencies.bat once, then start NEXORA again.
  exit /b 1
)

if not defined CORS_ORIGINS set "CORS_ORIGINS=http://localhost:8000,http://127.0.0.1:8000,http://localhost:5173,http://127.0.0.1:5173"
echo Starting NEXORA FastAPI backend at http://127.0.0.1:8000
start "NEXORA Backend - FastAPI" /D "%~dp0" "%PYTHON_EXE%" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
if errorlevel 1 (
  echo ERROR: Could not open the backend terminal.
  exit /b 1
)
