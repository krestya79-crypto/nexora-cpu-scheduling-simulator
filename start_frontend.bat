@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js is not installed or not on PATH.
  exit /b 1
)
if not exist "dist\index.html" (
  echo ERROR: Frontend build is missing. Run npm run build first.
  exit /b 1
)

echo Starting NEXORA frontend at http://127.0.0.1:5173
start "NEXORA Frontend - Node.js" /D "%~dp0" node dev-server.mjs
if errorlevel 1 (
  echo ERROR: Could not open the frontend terminal.
  exit /b 1
)
