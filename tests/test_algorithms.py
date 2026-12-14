import pytest

from backend.algorithms import ALGORITHMS, Process, schedule


def contention_processes():
    return [
        Process("A", 0, 8, 3),
        Process("B", 1, 4, 2),
        Process("C", 2, 2, 1),
        Process("D", 3, 1, 0),
    ]


@pytest.mark.parametrize("algorithm", ALGORITHMS)
def test_every_algorithm_completes_once_and_preserves_execution_invariants(algorithm):
    result = schedule(contention_processes(), algorithm, 2 if algorithm == "rr" else None)
    process_inputs = {process.pid: process for process in contention_processes()}
    result_rows = {row["pid"]: row for row in result["processes"]}
    assert set(result_rows) == set(process_inputs)
    assert len(result["processes"]) == len(process_inputs)
    assert result["metrics"]["average_response_time"] >= 0

    last_end = 0
    execution_total = {pid: 0 for pid in process_inputs}
    process_starts = {pid: [] for pid in process_inputs}
    for segment in result["gantt"]:
        assert segment["start"] >= last_end
        assert segment["end"] > segment["start"]
        assert segment["duration"] == pytest.approx(segment["end"] - segment["start"])
        if segment["pid"] is not None:
            process = process_inputs[segment["pid"]]
            assert segment["start"] >= process.arrival_time
            execution_total[segment["pid"]] += segment["end"] - segment["start"]
            process_starts[segment["pid"]].append(segment["start"])
        last_end = segment["end"]

    for pid, process in process_inputs.items():
        row = result_rows[pid]
        assert execution_total[pid] == pytest.approx(process.burst_time)
        assert row["completion_time"] == pytest.approx(max(
            segment["end"] for segment in result["gantt"] if segment["pid"] == pid
        ))
        assert row["turnaround_time"] == pytest.approx(row["completion_time"] - process.arrival_time)
        assert row["waiting_time"] == pytest.approx(row["turnaround_time"] - process.burst_time)
        assert row["response_time"] == pytest.approx(min(process_starts[pid]) - process.arrival_time)
        assert row["first_start_time"] == pytest.approx(min(process_starts[pid]))
    metrics = result["metrics"]
    assert metrics["average_waiting_time"] == pytest.approx(sum(row["waiting_time"] for row in result["processes"]) / len(process_inputs))
    assert metrics["average_turnaround_time"] == pytest.approx(sum(row["turnaround_time"] for row in result["processes"]) / len(process_inputs))
    assert metrics["average_response_time"] == pytest.approx(sum(row["response_time"] for row in result["processes"]) / len(process_inputs))
    first_arrival = min(process.arrival_time for process in process_inputs.values())
    final_completion = max(row["completion_time"] for row in result["processes"])
    assert metrics["elapsed_time"] == pytest.approx(final_completion - first_arrival)
    assert metrics["idle_time"] == pytest.approx(sum(max(0, min(s["end"], final_completion) - max(s["start"], first_arrival)) for s in result["gantt"] if s["pid"] is None))


@pytest.mark.parametrize("algorithm", ALGORITHMS)
def test_each_configuration_has_expected_dispatch_order(algorithm):
    result = schedule(contention_processes(), algorithm, 2 if algorithm == "rr" else None)
    first_pid_by_start = [segment["pid"] for segment in result["gantt"]]
    expected = {
        "fcfs": ["A", "B", "C", "D"],
        "sjf": ["A", "D", "C", "B"],
        "srtf": ["A", "B", "C", "C", "D", "B", "A"],
        "priority_np": ["A", "D", "C", "B"],
        "priority_p": ["A", "B", "C", "D", "C", "B", "A"],
        "rr": ["A", "B", "C", "A", "D", "B", "A", "A"],
    }
    assert first_pid_by_start == expected[algorithm]
    completion = {row["pid"]: row["completion_time"] for row in result["processes"]}
    expected_completion = {
        "fcfs": {"A": 8, "B": 12, "C": 14, "D": 15},
        "sjf": {"A": 8, "B": 15, "C": 11, "D": 9},
        "srtf": {"A": 15, "B": 8, "C": 4, "D": 5},
        "priority_np": {"A": 8, "B": 15, "C": 11, "D": 9},
        "priority_p": {"A": 15, "B": 8, "C": 5, "D": 4},
        "rr": {"A": 15, "B": 11, "C": 6, "D": 9},
    }
    assert completion == expected_completion[algorithm]


def test_priority_preemption_and_documented_lower_number_convention():
    processes = [Process("low", 0, 6, 5), Process("high", 2, 2, 1)]
    non_preemptive = schedule(processes, "priority_np")
    preemptive = schedule(processes, "priority_p")
    assert [(s["pid"], s["start"], s["end"]) for s in non_preemptive["gantt"]] == [
        ("low", 0, 6), ("high", 6, 8)
    ]
    assert [(s["pid"], s["start"], s["end"]) for s in preemptive["gantt"]] == [
        ("low", 0, 2), ("high", 2, 4), ("low", 4, 8)
    ]
    assert preemptive["priority_convention"] == "smaller number means higher priority"
    preemption = next(row for row in preemptive["decisions"] if row["preempted_pid"])
    assert preemption["preempted_pid"] == "low"
    assert "smaller priority number wins" in preemption["reason"]


def test_srtf_preempts_multiple_times_when_shorter_jobs_arrive():
    processes = [Process("long", 0, 10), Process("mid", 2, 5), Process("short", 4, 1)]
    result = schedule(processes, "srtf")
    assert [(s["pid"], s["start"], s["end"]) for s in result["gantt"]] == [
        ("long", 0, 2), ("mid", 2, 4), ("short", 4, 5), ("mid", 5, 8), ("long", 8, 16)
    ]
    preemptions = [row for row in result["decisions"] if row["preempted_pid"]]
    assert [row["preempted_pid"] for row in preemptions] == ["long", "mid"]
    assert "8 remaining" in preemptions[0]["reason"]
    assert "3 remaining" in preemptions[1]["reason"]


@pytest.mark.parametrize("algorithm", ALGORITHMS)
def test_single_process_and_idle_periods(algorithm):
    process = [Process("one", 4, 3, 2)]
    result = schedule(process, algorithm, 1 if algorithm == "rr" else None)
    assert result["gantt"][0] == {"pid": None, "start": 0, "end": 4, "duration": 4}
    assert sum(s["duration"] for s in result["gantt"] if s["pid"] == "one") == pytest.approx(3)
    assert result["processes"][0]["completion_time"] == pytest.approx(7)
    assert result["processes"][0]["waiting_time"] == pytest.approx(0)
    assert result["processes"][0]["response_time"] == pytest.approx(0)
    assert result["metrics"]["idle_time"] == pytest.approx(0)
    assert result["metrics"]["elapsed_time"] == pytest.approx(3)


def test_simultaneous_arrivals_and_equal_burst_ties_are_stable():
    processes = [Process("first", 0, 3, 2), Process("second", 0, 3, 2)]
    for algorithm in ("fcfs", "sjf", "srtf", "priority_np", "priority_p"):
        result = schedule(processes, algorithm)
        assert result["gantt"][0]["pid"] == "first"


@pytest.mark.parametrize("quantum", [1, 2, 4])
def test_round_robin_handles_multiple_quantums(quantum):
    result = schedule([Process("A", 0, 5), Process("B", 0, 3)], "rr", quantum)
    assert sum(s["end"] - s["start"] for s in result["gantt"] if s["pid"] == "A") == pytest.approx(5)
    assert sum(s["end"] - s["start"] for s in result["gantt"] if s["pid"] == "B") == pytest.approx(3)


def test_priority_is_required_only_for_priority_algorithms():
    processes = [Process("A", 0, 2), Process("B", 1, 1)]
    for algorithm in ("fcfs", "sjf", "srtf", "rr"):
        schedule(processes, algorithm, 1 if algorithm == "rr" else None)
    for algorithm in ("priority_np", "priority_p"):
        with pytest.raises(ValueError, match="Priority is required"):
            schedule(processes, algorithm)


def test_invalid_algorithm_quantum_and_empty_input():
    with pytest.raises(ValueError, match="At least one"):
        schedule([], "fcfs")
    with pytest.raises(ValueError, match="one of"):
        schedule([Process("A", 0, 1)], "unknown")
    with pytest.raises(ValueError, match="time quantum"):
        schedule([Process("A", 0, 1)], "rr")
