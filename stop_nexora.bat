@echo off
setlocal
echo Stopping NEXORA backend and frontend processes...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$targets=Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'uvicorn backend\.main:app' -or $_.CommandLine -match 'dev-server\.mjs' }; if(-not $targets){Write-Output 'No NEXORA server processes were found.';exit 0}; $targets | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; Write-Output ('Stopped process ' + $_.ProcessId) }"
echo NEXORA servers stopped.
endlocal
