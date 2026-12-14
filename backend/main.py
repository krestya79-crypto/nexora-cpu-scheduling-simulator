"""FastAPI service and static frontend entry point for NEXORA."""

from __future__ import annotations

from pathlib import Path
import os
from threading import RLock

from fastapi import FastAPI, HTTPException, status
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from .algorithms import ALGORITHMS, Process as ScheduledProcess, schedule
from .schemas import ComparisonInput, ProcessInput, SimulationInput

ROOT = Path(__file__).resolve().parent.parent


def _initial_processes() -> dict[str, ProcessInput]:
    # Clearly identified example input data; all metrics are computed from these values.
    examples = [
        ProcessInput(pid="P1", arrival_time=0, burst_time=7, priority=2),
        ProcessInput(pid="P2", arrival_time=2, burst_time=4, priority=1),
        ProcessInput(pid="P3", arrival_time=4, burst_time=1, priority=3),
        ProcessInput(pid="P4", arrival_time=5, burst_time=4, priority=2),
    ]
    return {process.pid: process for process in examples}


def _sample_processes(dataset: str) -> dict[str, ProcessInput]:
    samples = {
        "example": [
            ProcessInput(pid="P1", arrival_time=0, burst_time=7, priority=2),
            ProcessInput(pid="P2", arrival_time=2, burst_time=4, priority=1),
            ProcessInput(pid="P3", arrival_time=4, burst_time=1, priority=3),
            ProcessInput(pid="P4", arrival_time=5, burst_time=4, priority=2),
        ],
        "preemption": [
            ProcessInput(pid="P1", arrival_time=0, burst_time=8, priority=3),
            ProcessInput(pid="P2", arrival_time=1, burst_time=4, priority=2),
            ProcessInput(pid="P3", arrival_time=2, burst_time=2, priority=1),
            ProcessInput(pid="P4", arrival_time=3, burst_time=1, priority=0),
        ],
        "priority": [
            ProcessInput(pid="P1", arrival_time=0, burst_time=5, priority=3),
            ProcessInput(pid="P2", arrival_time=1, burst_time=3, priority=1),
            ProcessInput(pid="P3", arrival_time=2, burst_time=4, priority=2),
            ProcessInput(pid="P4", arrival_time=4, burst_time=2, priority=0),
        ],
        "sjf_srtf": [
            ProcessInput(pid="P1", arrival_time=0, burst_time=8, priority=2),
            ProcessInput(pid="P2", arrival_time=1, burst_time=4, priority=1),
            ProcessInput(pid="P3", arrival_time=2, burst_time=2, priority=3),
            ProcessInput(pid="P4", arrival_time=3, burst_time=1, priority=0),
        ],
        "rr_quantum": [
            ProcessInput(pid="P1", arrival_time=0, burst_time=5, priority=2),
            ProcessInput(pid="P2", arrival_time=1, burst_time=3, priority=1),
            ProcessInput(pid="P3", arrival_time=2, burst_time=4, priority=3),
        ],
        "idle_gaps": [
            ProcessInput(pid="P1", arrival_time=2, burst_time=2, priority=2),
            ProcessInput(pid="P2", arrival_time=8, burst_time=1, priority=1),
        ],
    }
    if dataset not in samples:
        raise HTTPException(status_code=404, detail="Unknown sample dataset. Choose example, preemption, priority, sjf_srtf, rr_quantum, or idle_gaps.")
    return {process.pid: process for process in samples[dataset]}


def create_app() -> FastAPI:
    app = FastAPI(title="NEXORA CPU Scheduling Simulator", version="1.0.0")
    configured_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:8000,http://127.0.0.1:8000,http://localhost:5173,http://127.0.0.1:5173",
    )
    allowed_origins = [origin.strip().rstrip("/") for origin in configured_origins.split(",") if origin.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type"],
    )
    app.state.processes = _initial_processes()
    app.state.lock = RLock()

    built_static = ROOT / "dist" / "static"
    static_dir = built_static if built_static.exists() else ROOT / "static"
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

    @app.get("/", include_in_schema=False)
    def frontend() -> FileResponse:
        built_page = ROOT / "dist" / "index.html"
        page = built_page if built_page.exists() else ROOT / "index.html"
        return FileResponse(page, media_type="text/html")

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "application": "NEXORA"}

    @app.get("/api/processes")
    def list_processes() -> list[ProcessInput]:
        with app.state.lock:
            return list(app.state.processes.values())

    @app.post("/api/processes/reset")
    def reset_processes() -> list[ProcessInput]:
        with app.state.lock:
            app.state.processes = _initial_processes()
            return list(app.state.processes.values())

    @app.post("/api/processes/reset/{dataset}")
    def load_sample_dataset(dataset: str) -> list[ProcessInput]:
        replacement = _sample_processes(dataset)
        with app.state.lock:
            app.state.processes = replacement
            return list(app.state.processes.values())

    @app.post("/api/processes", status_code=status.HTTP_201_CREATED)
    def create_process(process: ProcessInput) -> ProcessInput:
        with app.state.lock:
            if process.pid in app.state.processes:
                raise HTTPException(status_code=409, detail=f"Process ID {process.pid} already exists.")
            app.state.processes[process.pid] = process
        return process

    @app.put("/api/processes/{pid}")
    def update_process(pid: str, process: ProcessInput) -> ProcessInput:
        if pid != process.pid:
            raise HTTPException(status_code=422, detail="The path process ID must match the submitted process ID.")
        with app.state.lock:
            if pid not in app.state.processes:
                raise HTTPException(status_code=404, detail=f"Process ID {pid} was not found.")
            app.state.processes[pid] = process
        return process

    @app.delete("/api/processes/{pid}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_process(pid: str) -> None:
        with app.state.lock:
            if pid not in app.state.processes:
                raise HTTPException(status_code=404, detail=f"Process ID {pid} was not found.")
            del app.state.processes[pid]

    @app.delete("/api/processes", status_code=status.HTTP_204_NO_CONTENT)
    def clear_processes() -> None:
        with app.state.lock:
            app.state.processes = {}

    @app.post("/api/simulate")
    def simulate(request: SimulationInput) -> dict:
        with app.state.lock:
            processes = list(app.state.processes.values())
        if not processes:
            raise HTTPException(status_code=400, detail="Add at least one process before simulating.")
        if request.algorithm == "rr" and request.time_quantum is None:
            raise HTTPException(status_code=422, detail="Round Robin requires a positive time quantum.")
        try:
            return schedule(
                [ScheduledProcess(**process.model_dump()) for process in processes],
                request.algorithm,
                request.time_quantum,
            )
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.post("/api/compare")
    def compare(request: ComparisonInput) -> dict:
        if request.processes is None:
            with app.state.lock:
                processes = list(app.state.processes.values())
        else:
            processes = request.processes
        if not processes:
            raise HTTPException(status_code=400, detail="Add at least one process before comparing algorithms.")
        duplicate_ids = len({process.pid for process in processes}) != len(processes)
        if duplicate_ids:
            raise HTTPException(status_code=422, detail="Process IDs must be unique.")
        scheduled = [ScheduledProcess(**process.model_dump()) for process in processes]
        missing_priorities = [process.pid for process in scheduled if process.priority is None]
        if missing_priorities:
            raise HTTPException(status_code=422, detail=f"Priority is required for all six-algorithm comparison: {', '.join(missing_priorities)}.")
        quantum = request.time_quantum
        results = [schedule(scheduled, algorithm, quantum if algorithm == "rr" else None) for algorithm in ALGORITHMS]
        return {
            "process_count": len(processes),
            "time_quantum": quantum,
            "input_processes": [process.model_dump() for process in processes],
            "results": [
                {"algorithm": result["algorithm"], "priority_convention": result["priority_convention"], **result["metrics"]}
                for result in results
            ],
            "schedules": results,
        }

    return app


app = create_app()
