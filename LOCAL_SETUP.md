# NEXORA Local Setup for Windows

NEXORA runs entirely on the local computer. The browser frontend is served by Node.js at `http://127.0.0.1:5173`; the FastAPI backend and API run at `http://127.0.0.1:8000`.

## Requirements

- Windows 10 or 11.
- Python 3.10 or newer. During installation, enable **Add Python to PATH**, or install the Python launcher (`py`).
- Node.js 20.11 or newer, which includes npm.
- Internet access for the first dependency install only. The application itself uses local files and local services after installation.

## First-time installation

1. Download or clone the project and open its root folder (the folder containing `package.json` and `requirements.txt`).
2. Double-click `install_dependencies.bat` while connected to the internet. This creates `.venv` and installs FastAPI, Uvicorn, Pytest, and HTTPX. No npm packages are needed; the frontend server uses Node's built-in modules.
3. Wait for the installer to report success and press a key to close it.

The DM Mono, DM Sans, and Manrope font files used by the design are bundled in `static/fonts`, so the interface does not need Google Fonts or another online service after installation.

## Start and stop

1. Double-click `start_nexora.bat` in the project root.
2. Two terminal windows open: **NEXORA Backend - FastAPI** and **NEXORA Frontend - Node.js**. Keep both open while using the application.
3. The launcher checks Node.js, Python packages, port availability, builds the frontend, waits for the FastAPI health check, starts Node's local frontend server, and opens the browser.
4. Use **Process Manager**, scheduling algorithms, comparison, charts, Calculation Center, and Learning Mode in the browser as usual.
5. Double-click `stop_nexora.bat` to stop the NEXORA Uvicorn and Node frontend processes. Their terminal windows close with the server processes.

| Local service | Address |
|---|---|
| NEXORA frontend | `http://127.0.0.1:5173` |
| FastAPI API | `http://127.0.0.1:8000` |
| API documentation | `http://127.0.0.1:8000/docs` |
| API health check | `http://127.0.0.1:8000/api/health` |

## Manual start

Open two PowerShell windows in the project root. In the first:

```powershell
.\.venv\Scripts\Activate.ps1
$env:CORS_ORIGINS = "http://localhost:8000,http://127.0.0.1:8000,http://localhost:5173,http://127.0.0.1:5173"
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

In the second:

```powershell
npm run build
npm run dev
```

Open `http://127.0.0.1:5173`. Press **Ctrl+C** in each terminal to stop its server.

## Troubleshooting

- **Node.js not found:** Install Node.js 20.11 or newer, then close and reopen the terminals so the updated PATH is loaded.
- **Python not found:** Install Python 3.10 or newer and enable PATH, or install the `py` launcher. Run `install_dependencies.bat` again.
- **FastAPI or Uvicorn missing:** Run `install_dependencies.bat` once. It installs into the project `.venv` used by the launcher.
- **Port 8000 or 5173 is already in use:** Close the other local server using that port, then run `start_nexora.bat` again. The launcher refuses to start over an existing listener.
- **Frontend says it cannot reach the backend:** Keep both NEXORA terminal windows open. Check that the backend window reports startup complete and that `http://127.0.0.1:8000/api/health` returns `{"status":"ok","application":"NEXORA"}`.
- **PowerShell activation is blocked:** The one-click batch files do not require activation. For manual setup, run `Set-ExecutionPolicy -Scope Process Bypass` in that PowerShell window, then activate `.venv`.
- **Browser opens before the app is ready:** Wait a few seconds and refresh. The launcher waits for the backend health endpoint before opening the browser.

The process queue is stored in memory and resets to the example dataset when the backend restarts. No database is required.
