# NEXORA implementation study guide

## Architecture and request path

The existing page shell in `index.html` retains the NEXORA brand, splash credits, colors, responsive dashboard, and navigation. `static/app.js` handles input forms, view navigation, API calls, and rendering; it contains no scheduling calculations. `npm run build` checks the JavaScript syntax and copies those existing frontend files into `dist/`. FastAPI serves the built frontend when available.

`backend/main.py` defines FastAPI routes, Pydantic request validation, sample workloads, and in-memory process CRUD. `backend/algorithms.py` owns all six scheduling algorithms and computes Gantt intervals and metrics. `backend/scheduler.py` re-exports the scheduler symbols for compatibility with the earlier code. The API copies the current process list under a lock before scheduling. Restarting the single-process development server restores the example workload.

## Process input and priority rule

Each process has an ID, nonnegative arrival time, positive burst time, and optional integer priority in the range 0–100. The process modal permits an empty priority for FCFS, SJF, SRTF, and RR. Priority NP, Priority P, and six-way comparison require a value for every process. **Smaller priority numbers indicate higher priority.**

The Process Manager can create, edit, and delete records. Three sample workloads are available: the basic example, a preemption demonstration, and a priority demonstration. A process mutation clears displayed results so the chart and metrics cannot be mistaken for calculations from the updated input.

## Scheduling implementations

All algorithms start the simulation clock at zero. When the ready set is empty, the scheduler advances to the next arrival and emits an idle Gantt interval. Equal arrival times preserve input order.

### FCFS — non-preemptive

Processes are selected in arrival order. Each selected process runs for its full burst. This is easy to reason about and has no starvation caused by priority or burst ranking, but a long first process can make short jobs wait (the convoy effect).

### SJF — non-preemptive

At dispatch, choose the available process with the smallest total burst, then break ties by arrival and input order. Once it starts, it finishes. SJF can reduce average waiting time for known workloads, but requires burst estimates and can starve long jobs as short jobs keep arriving.

### SRTF — preemptive SJF

At every arrival/completion decision, choose the available process with the smallest remaining burst. The current process runs only until it finishes or the next process arrives, at which point all ready jobs are ranked again. Equal remaining times retain the older ready process. SRTF is more responsive to short jobs than SJF but can create more switches and starve long jobs.

### Priority (Non-Preemptive)

Choose the ready process with the smallest numeric priority, then arrival and input order. It runs to completion. This is appropriate when interruptions are undesirable, but a continuing stream of higher-priority work can starve lower-priority jobs.

### Priority (Preemptive)

At each arrival/completion boundary, select the ready process with the smallest numeric priority. A newly arrived strictly higher-priority process preempts the current one; ties keep the older process running. It improves urgent-work response but may generate many execution blocks and starve low-priority work.

### Round Robin — preemptive

The scheduler uses a FIFO ready queue. A dispatched process runs for `min(time quantum, remaining burst)`. Arrivals during a slice join the queue before an unfinished current process is requeued. Finished processes leave the queue. A shorter quantum improves turn-taking but creates more slices; a longer quantum trends toward FCFS. The quantum must be positive.

## شرح سريع بالمصري

- **FCFS:** أول عملية توصل تتنفذ الأول، وبتكمل للآخر. سهل وواضح، لكن الطويلة ممكن تعطل الطابور.
- **SJF:** أقصر عملية جاهزة تشتغل وتكمل. ممكن تقلل متوسط الانتظار، لكن الطويلة ممكن تتجوع ولازم نعرف وقت التنفيذ.
- **SRTF:** بنختار أقل وقت متبقي ونقدر نوقف العملية لو وصلت أقصر. استجابته للقصير أحسن، لكن فيه تبديلات أكتر واحتمال تجويع الطويل.
- **Priority Non-Preemptive:** بنختار رقم الأولوية الأصغر وبنسيب العملية تخلص. بيحترم الأهمية من غير مقاطعة، لكن الأولوية المنخفضة ممكن تتأخر.
- **Priority Preemptive:** وصول عملية بأولوية أعلى يوقف الحالية مؤقتاً. سريع للحالات المهمة، لكن ممكن يسبب مقاطعات وتجويع.
- **Round Robin:** كل عملية تاخد دور في طابور FIFO لمدة Quantum. بيوزع المعالج بعدل؛ الصغير بيزود التبديل والكبير بيقربه من FCFS.

## Preemptive versus non-preemptive

In non-preemptive scheduling, once a process receives the CPU it keeps it until its burst completes. FCFS, SJF, and Priority NP behave this way. Preemptive scheduling can stop a process and resume it later: SRTF and Priority P reconsider at arrivals, while RR switches at quantum expiration. Preemption can improve response and fairness but creates more intervals and switching overhead (the simulator models intervals, not OS context-switch cost).

## SJF compared with SRTF

Both favor short CPU work. SJF ranks total burst only when the CPU becomes free and never interrupts the chosen process. SRTF ranks remaining burst at each scheduling event and can interrupt a longer job if a shorter remaining job becomes available. For A `(arrival 0, burst 7)` and B `(arrival 2, burst 4)`, SJF runs A `0–7`, then B `7–11`; SRTF runs A `0–2`, B `2–6`, then A `6–11`, because B has a shorter burst than A's remaining 5 units at t=2.

## Priority example

For A `(arrival 0, burst 5, priority 2)` and B `(arrival 1, burst 3, priority 1)`, lower number means higher priority.

- Priority NP: A `0–5`, B `5–8`; B completion 8, turnaround `8−1=7`, waiting `7−3=4`, response `5−1=4`.
- Priority P: A `0–1`, B `1–4`, A `4–8`; B turnaround 3, waiting 0, response 0; A turnaround 8, waiting 3, response 0.

## Gantt timeline and metrics

Each Gantt item is `{pid, start, end, duration}`; idle CPU uses `pid: null`. The preemptive algorithms preserve each dispatch interval, even when a process resumes later. The backend returns the first start timestamp and a decision log for each dispatch, including the process selected, ready candidates, and any preempted process. The frontend draws those backend intervals to a horizontally scaled SVG; hover or keyboard focus exposes process ID and exact start/end times.

```text
completion time = end of the process's last execution interval
turnaround time = completion time - arrival time
waiting time    = turnaround time - burst time
response time   = first start time - arrival time
average metric  = sum of per-process metric / process count
elapsed_time    = final completion time - first arrival time
CPU utilization = sum of burst times / elapsed_time * 100
throughput      = process count / elapsed_time
idle_time       = idle Gantt duration clipped to [first arrival, final completion]
```

Initial and later CPU idle intervals are included in elapsed time. Response time is not the same as waiting time for a preempted process: response measures only the wait before its first CPU start.

## API schemas and routes

`ProcessInput.priority` is optional generally. `SimulationInput.algorithm` accepts `fcfs`, `sjf`, `srtf`, `priority_np`, `priority_p`, or `rr`; RR requires `time_quantum`. `/api/simulate` returns per-process completion, turnaround, waiting, and response values, all averages, utilization, throughput, and the complete Gantt timeline. `/api/compare` accepts the current process snapshot and RR quantum, runs all six using identical inputs, and returns summary metrics plus each full schedule and decision trace. Priority is required for the priority algorithms and six-algorithm comparison. Initial idle intervals still appear in the Gantt chart, but metric idle time and elapsed time both start at the first process arrival.

The browser comparison view computes its six metric charts, ties-aware leader lists, insights, and six expandable Gantt timelines from `/api/compare` results. Its displayed comparison is cleared when process inputs or the comparison quantum change. The sample selector has `example`, `preemption`, `priority`, `sjf_srtf`, `rr_quantum`, and `idle_gaps`; Process Queue also supports a queue clear and default-data reset.

The Calculation Center renders these returned process values, backend averages, idle/busy metrics, interval durations, and decision trace. Its JavaScript formats formula substitutions for display but does not schedule processes or recalculate aggregate metrics. Learning Mode reveals English and Egyptian Arabic formula explanations.

CRUD routes are `GET/POST /api/processes`, `PUT/DELETE /api/processes/{pid}`, plus sample loading at `POST /api/processes/reset/{example|preemption|priority}`. FastAPI/Pydantic validates IDs, numeric bounds, algorithm names, and quantum; the scheduler checks its direct-call preconditions as well.

## Tests and viva preparation

`tests/test_algorithms.py` tests six configurations, exact preemption order, priority handling, ties, idle intervals, single-process workloads, RR quanta, execution totals, non-overlap, completion, waiting, response, and turnaround formulas. API tests also verify the Calculation Center source fields, averages, Gantt durations, idle time, and decision trace for all six algorithms. Run `python -m pytest -q`. See [VIVA.md](VIVA.md) for English and Egyptian Arabic questions and answers.
