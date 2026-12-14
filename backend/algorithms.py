"""Six deterministic CPU scheduling algorithms and derived performance metrics."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from .metrics import calculate_metrics

Algorithm = Literal["fcfs", "sjf", "srtf", "priority_np", "priority_p", "rr"]
PREEMPTIVE_ALGORITHMS = {"srtf", "priority_p"}
PRIORITY_ALGORITHMS = {"priority_np", "priority_p"}
ALGORITHMS: tuple[Algorithm, ...] = ("fcfs", "sjf", "srtf", "priority_np", "priority_p", "rr")


@dataclass(frozen=True, slots=True)
class Process:
    pid: str
    arrival_time: float
    burst_time: float
    priority: int | None = None


@dataclass(frozen=True, slots=True)
class Segment:
    pid: str | None
    start: float
    end: float


def schedule(processes: list[Process], algorithm: Algorithm, quantum: float | None = None) -> dict:
    """Run one algorithm. Lower numeric priority means higher priority."""
    if not processes:
        raise ValueError("At least one process is required.")
    if algorithm not in ALGORITHMS:
        raise ValueError(f"Algorithm must be one of: {', '.join(ALGORITHMS)}.")
    if algorithm == "rr" and (quantum is None or quantum <= 0):
        raise ValueError("Round Robin requires a time quantum greater than zero.")
    if algorithm in PRIORITY_ALGORITHMS:
        missing = [p.pid for p in processes if p.priority is None]
        if missing:
            raise ValueError(f"Priority is required for every process in priority scheduling: {', '.join(missing)}.")

    ordered = sorted(enumerate(processes), key=lambda pair: (pair[1].arrival_time, pair[0]))
    input_order = {process.pid: index for index, process in enumerate(processes)}
    remaining = {p.pid: p.burst_time for p in processes}
    completion: dict[str, float] = {}
    first_start: dict[str, float] = {}
    segments: list[Segment] = []
    decisions: list[dict] = []
    last_running: Process | None = None

    def add_segment(pid: str | None, start: float, end: float) -> None:
        if end <= start:
            return
        # Keep each process dispatch as a distinct interval. Only adjacent idle periods merge.
        if pid is None and segments and segments[-1].pid is None and segments[-1].end == start:
            previous = segments.pop()
            segments.append(Segment(None, previous.start, end))
        else:
            segments.append(Segment(pid, start, end))

    def rank(process: Process) -> tuple[float, float, int]:
        if algorithm in {"sjf", "srtf"}:
            first = process.burst_time if algorithm == "sjf" else remaining[process.pid]
        elif algorithm in PRIORITY_ALGORITHMS:
            first = float(process.priority)  # validated above
        else:
            first = process.arrival_time
        return first, process.arrival_time, input_order[process.pid]

    time = 0.0
    next_index = 0
    ready: list[Process] = []

    while len(completion) < len(processes):
        while next_index < len(ordered) and ordered[next_index][1].arrival_time <= time:
            ready.append(ordered[next_index][1])
            next_index += 1

        if not ready:
            next_arrival = ordered[next_index][1].arrival_time
            add_segment(None, time, next_arrival)
            decisions.append({
                "time": time,
                "event": "idle",
                "reason": f"No process has arrived; CPU remains idle until {next_arrival:g}.",
                "next_arrival": next_arrival,
            })
            time = next_arrival
            last_running = None
            continue

        candidates = list(ready)
        if algorithm == "rr":
            current = ready.pop(0)
        else:
            current = min(ready, key=rank)
            ready.remove(current)
        first_start.setdefault(current.pid, time)

        preempted_pid = None
        if algorithm in PREEMPTIVE_ALGORITHMS and last_running and last_running.pid != current.pid:
            preempted_pid = last_running.pid
        if algorithm == "fcfs":
            reason = f"FCFS selects the earliest arrived ready process ({current.pid})."
        elif algorithm == "sjf":
            reason = f"SJF selects the shortest total burst among ready processes ({current.pid}, BT {current.burst_time:g})."
        elif algorithm == "srtf":
            reason = f"SRTF selects the least remaining time ({current.pid}, remaining {remaining[current.pid]:g})."
        elif algorithm in PRIORITY_ALGORITHMS:
            reason = f"Priority scheduling selects {current.pid} (priority {current.priority}; smaller number means higher priority)."
        else:
            reason = f"Round Robin selects the FIFO queue head ({current.pid}) for up to quantum {float(quantum):g}."
        if preempted_pid:
            if algorithm == "srtf":
                reason += f" {preempted_pid} is preempted with {remaining[preempted_pid]:g} remaining; {current.pid} has {remaining[current.pid]:g}, which is shorter."
            else:
                previous_priority = next(candidate.priority for candidate in candidates if candidate.pid == preempted_pid)
                reason += f" {preempted_pid} (priority {previous_priority}) is preempted by {current.pid} (priority {current.priority}); the smaller priority number wins."
        decisions.append({
            "time": time,
            "event": "dispatch",
            "pid": current.pid,
            "reason": reason,
            "preempted_pid": preempted_pid,
            "ready_processes": [
                {"pid": candidate.pid, "remaining_time": remaining[candidate.pid], "priority": candidate.priority}
                for candidate in candidates
            ],
        })

        if algorithm == "rr":
            duration = min(float(quantum), remaining[current.pid])
        elif algorithm in PREEMPTIVE_ALGORITHMS:
            next_arrival = ordered[next_index][1].arrival_time if next_index < len(ordered) else float("inf")
            duration = min(remaining[current.pid], next_arrival - time)
        else:
            duration = remaining[current.pid]

        end = time + duration
        add_segment(current.pid, time, end)
        remaining[current.pid] -= duration
        time = end

        if remaining[current.pid] <= 1e-12:
            remaining[current.pid] = 0.0
            completion[current.pid] = time

        # New arrivals join before the just-run process is requeued. For preemptive
        # priority/SRTF, the next dispatch reevaluates all ready processes immediately.
        while next_index < len(ordered) and ordered[next_index][1].arrival_time <= time:
            ready.append(ordered[next_index][1])
            next_index += 1

        if current.pid not in completion:
            ready.append(current)
            last_running = current
        else:
            last_running = None

    process_results = []
    for process in processes:
        completed_at = completion[process.pid]
        turnaround = completed_at - process.arrival_time
        waiting = max(0.0, turnaround - process.burst_time)
        response = first_start[process.pid] - process.arrival_time
        process_results.append({
            "pid": process.pid,
            "arrival_time": process.arrival_time,
            "burst_time": process.burst_time,
            "priority": process.priority,
            "first_start_time": first_start[process.pid],
            "completion_time": completed_at,
            "turnaround_time": turnaround,
            "waiting_time": waiting,
            "response_time": response,
        })

    metrics = calculate_metrics(process_results, segments, completion, processes)
    return {
        "algorithm": algorithm,
        "time_quantum": quantum if algorithm == "rr" else None,
        "priority_convention": "smaller number means higher priority" if algorithm in PRIORITY_ALGORITHMS else None,
        "processes": process_results,
        "gantt": [
            {"pid": segment.pid, "start": segment.start, "end": segment.end, "duration": segment.end - segment.start}
            for segment in segments
        ],
        "decisions": decisions,
        "metrics": metrics,
    }
