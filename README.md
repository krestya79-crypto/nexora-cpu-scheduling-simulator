# NEXORA — CPU Scheduling Simulator

**Intelligent Process Scheduling & Performance Analysis**

NEXORA is the existing dark navy, violet, and electric-blue CPU scheduling simulator, expanded to support six algorithms. Its FastAPI backend performs all scheduling and metric calculations; the browser renders API results, including each actual Gantt execution interval.

Public source repository: [github.com/krestya79-crypto/nexora-cpu-scheduling-simulator](https://github.com/krestya79-crypto/nexora-cpu-scheduling-simulator).

## Project overview

NEXORA — CPU Scheduling Simulator is a single-page application for entering process workloads, running CPU scheduling algorithms, studying their calculations, and comparing their performance. The project uses the existing HTML/CSS/vanilla JavaScript frontend, an ES module build script running on Node.js, and a Python FastAPI backend. It is not a React application.

## Features

- Create, edit, delete, clear, reset, and load sample processes.
- Run FCFS, non-preemptive SJF, SRTF, non-preemptive Priority, preemptive Priority, and configurable Round Robin.
- Inspect completion, waiting, turnaround, and response times, plus CPU utilization, throughput, and elapsed/idle time.
- Explore actual Gantt intervals, scheduler decision traces, step-by-step calculations, and English/Egyptian Arabic learning notes.
- Compare all six policies on the current input snapshot with interactive metric charts, rankings, insights, and Gantt charts.
- Preserve the official splash screen, NEXORA branding, About Project page, and university credits.

## Technologies

- Frontend: HTML5, CSS, vanilla JavaScript, browser SVG charts.
- Frontend build: Node.js 20.11 or newer; no third-party Node packages are required.
- Backend: Python 3.10 or newer, FastAPI, Pydantic, and Uvicorn.
- Tests: Pytest and HTTPX.

## Screenshots

Screenshots are not included in this repository yet. Add genuine application captures under `docs/screenshots/` and link them here when available.

## Algorithms

| Configuration | Behavior | Main trade-off |
|---|---|---|
| FCFS | Arrival order; non-preemptive | Simple and predictable; a long process can delay a queue (convoy effect). |
| SJF | Shortest arrived burst; non-preemptive | Often lowers average waiting time; needs burst estimates and long jobs may starve. |
| SRTF | Shortest remaining burst; preemptive | Quickly serves short jobs; can preempt frequently and starve long jobs. |
| Priority (Non-Preemptive) | Highest-priority ready process runs to completion | Respects urgency with fewer interruptions; low-priority work may starve. |
| Priority (Preemptive) | A newly ready higher-priority process preempts the current one | Responds to urgent work quickly; may interrupt often and starve low priorities. |
| Round Robin | FIFO ready queue, bounded by a configurable positive quantum | Shares CPU fairly; a tiny quantum adds dispatch overhead, while a very large one approaches FCFS. |

### شرح الخوارزميات بالمصري

- **FCFS:** بتنّفذ العمليات بترتيب الوصول ومن غير ما تقطع العملية الحالية. ميزتها بسيطة ومفيهاش تجويع بسبب ترتيب الأولوية؛ عيبها إن عملية طويلة ممكن تأخر اللي وراها.
- **SJF:** بتختار أقصر وقت تنفيذ من العمليات الجاهزة وبتسيبها تخلص. ممكن تقلل متوسط الانتظار؛ لكن العملية الطويلة ممكن تستنى كتير ولازم نعرف وقت التنفيذ.
- **SRTF:** نفس فكرة SJF لكن بتقارن الوقت المتبقي وبتسمح بالاقتطاع. بتستجيب أسرع للعمليات القصيرة؛ لكن التبديلات أكتر والعمليات الطويلة ممكن تتجوع.
- **Priority (Non-Preemptive):** بتختار أعلى أولوية (الرقم الأصغر) وبتكمل العملية للآخر. مناسبة لما مانحبش المقاطعة؛ لكن الأولوية الأقل ممكن تتأخر.
- **Priority (Preemptive):** عملية بأولوية أعلى تقدر تقاطع الحالية. بتخدم المهم بسرعة؛ لكن المقاطعات والتجويع ممكن يزيدوا.
- **Round Robin:** كل عملية تاخد دور في طابور FIFO لمدة Quantum محدد. عادلة في توزيع الدور؛ Quantum صغير يعمل شرائح وتبديلات كتير والكبير يقرب السلوك من FCFS.

**Priority convention:** smaller integer means higher priority. Equal-ranked processes are ordered by arrival time, then original input order. For SRTF and preemptive priority, ties favor the currently older ready process, so an equal-ranked arrival does not cause a needless preemption. FCFS/SJF/priority NP finish the selected burst; SRTF/priority P may preempt at arrivals; RR rotates at quantum boundaries.

Priority is optional process metadata for non-priority simulations. Every process must have a priority before a priority simulation or six-algorithm comparison.

## Metrics

- Completion time: clock time when the final CPU slice ends.
- Turnaround time = completion time − arrival time.
- Waiting time = turnaround time − burst time.
- Response time = first start time − arrival time.
- Average waiting, turnaround, and response times are means across the workload.
- Total elapsed time = final completion time − first arrival time. CPU utilization = total burst time ÷ total elapsed time × 100. Throughput = process count ÷ total elapsed time. Idle time is measured inside that same interval; pre-arrival idle remains visible in the Gantt chart but is excluded from those metrics.
- Throughput = process count ÷ the same elapsed time.

All time inputs must use consistent units. Priority is an integer from 0 to 100. IDs use letters, digits, `_` or `-`. Arrival time is nonnegative and burst time and RR quantum must be positive.

## Calculation Center

The Calculation Center page uses the latest `/api/simulate` response. Its process table shows first start time, completion, turnaround, waiting, and response values; expandable cards show the substitutions for each process. Average cards substitute all backend per-process values and display the backend average. CPU cards show busy time, idle time, elapsed time, utilization, and throughput. The backend also returns the Gantt block duration and a scheduler decision trace so the page can explain idle gaps, Round Robin slices, and SRTF/priority preemptions without rerunning scheduling in JavaScript. Turn on **Learning Mode** for plain English and Egyptian Arabic explanations.

The Algorithm Comparison Center submits a snapshot of the current process queue and Round Robin quantum to `/api/compare`. The endpoint returns metric rows and six full schedules with process calculations, Gantt intervals, and decision traces. The interface derives the six metric charts, five-metric leader lists, tie-aware insights, and six expandable Gantt charts from those returned results. Editing process form values or changing the comparison quantum invalidates the displayed comparison. Process Queue includes six built-in sample workloads, clear-all, and default reset controls.

## Example calculation

For A `(arrival 0, burst 5, priority 2)` and B `(arrival 1, burst 3, priority 1)`, priority is smaller-number-first.

- Non-preemptive priority: A runs `0–5`, B `5–8`. B completes at 8, turnaround is `8−1=7`, waiting is `7−3=4`, and response is `5−1=4`.
- Preemptive priority: A runs `0–1`, B `1–4`, A `4–8`. B completes at 4, turnaround is 3, waiting is 0, response is 0. A completes at 8, turnaround is 8, waiting is 3, response is 0.

## Install and run (PowerShell)

Run these commands from the project folder:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
npm run build
python -m uvicorn backend.main:app --reload
```

Open <http://127.0.0.1:8000>. FastAPI serves `dist/index.html`, `dist/static/app.js`, and the API from one origin. The current frontend is the existing HTML/CSS/JavaScript app; `npm run build` syntax-checks its JavaScript and copies the preserved UI into `dist/`.

Run tests with:

```powershell
python -m pytest -q
```

API docs: <http://127.0.0.1:8000/docs>. Health: <http://127.0.0.1:8000/api/health>.

## API

- `GET /api/processes`
- `POST /api/processes` with `{ "pid": "P5", "arrival_time": 0, "burst_time": 3, "priority": 2 }` (`priority` may be omitted or null outside priority scheduling)
- `PUT /api/processes/{pid}`
- `DELETE /api/processes/{pid}`
- `POST /api/processes/reset/{example|preemption|priority}` to load a sample dataset
- `DELETE /api/processes` to clear the queue
- `POST /api/simulate` with `{ "algorithm": "srtf" }`, `{ "algorithm": "priority_p" }`, or `{ "algorithm": "rr", "time_quantum": 2 }`
- `POST /api/compare` with `{ "time_quantum": 2 }` to compare all six configurations on the same process inputs

Process records are held in memory and return to the example dataset after a server restart.

## GitHub setup

Create an empty GitHub repository without initializing it with a README, license, or `.gitignore` (this project already has those files). From the project root, initialize Git only if this folder is not already a repository, commit the files, add the repository URL as `origin`, and push the `main` branch. See the deployment instructions below for the exact commands. The `.gitignore` excludes virtual environments, caches, Node dependencies, generated builds, and local environment files.

## Deploying the frontend to Vercel

Import the GitHub repository in Vercel and set the project root to the repository root (the folder containing `package.json` and `vercel.json`). The configured build command is `npm run build`; output directory is `dist`. There is no client-side URL router, so a routing fallback is not needed.

Set the Vercel environment variable `NEXORA_API_BASE` to the public origin of the Render backend, for example `https://nexora-cpu-scheduling-api.onrender.com` (no trailing slash required). Set it for Production and Preview if both environments have corresponding backend CORS origins. Trigger a new deployment after changing it because the value is embedded at build time. If unset, the frontend uses same-origin API requests, which is suitable for local use but not for split Vercel/Render hosting.

## Deploying the backend to Render

Create a Render Web Service from the same repository and use the repository root as its root directory. `render.yaml` explicitly selects the Free compute plan and configures Python, `pip install -r requirements.txt`, the Uvicorn start command, and `/api/health` health checking. Render provides the `PORT` variable; Uvicorn binds to `0.0.0.0` and uses that value. Render Free services can spin down when idle, so the first request after inactivity may be delayed.

Set Render's `CORS_ORIGINS` environment variable to the exact public frontend origin, such as `https://your-project.vercel.app`. For multiple approved frontends, use a comma-separated list of exact origins. After both services are deployed, set Vercel's `NEXORA_API_BASE` to the Render service origin, redeploy Vercel, and check `https://<render-service>.onrender.com/api/health` and the public Vercel app.

The process queue is in memory. On Render, it resets when the service restarts and is not shared between multiple service instances; persistent multi-user workloads require a database, which this project does not currently implement.

### Deployment environment variables

| Service | Variable | Value |
|---|---|---|
| Vercel | `NEXORA_API_BASE` | Render backend origin, e.g. `https://nexora-cpu-scheduling-api.onrender.com` |
| Render | `CORS_ORIGINS` | Exact Vercel frontend origin, e.g. `https://your-project.vercel.app` |

No API keys or credentials are required by the application. Do not commit `.env` files.

## Official University Credits

UNDER THE SUPERVISION OF

Eng. Maha Samir

Dr. Soha Salah Elashrey

DEVELOPED BY

Ahmed Waleed Reda Gad

Student ID: 8251071

COURSE

Operating System
