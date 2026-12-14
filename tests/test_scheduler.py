import pytest

from backend.scheduler import Process, schedule


def example_processes():
    return [
        Process("P1", 0, 7),
        Process("P2", 2, 4),
        Process("P3", 4, 1),
        Process("P4", 5, 4),
    ]


def test_fcfs_completion_turnaround_waiting_and_gantt():
    result = schedule(example_processes(), "fcfs")
    rows = {row["pid"]: row for row in result["processes"]}
    assert [(s["pid"], s["start"], s["end"]) for s in result["gantt"]] == [
        ("P1", 0, 7), ("P2", 7, 11), ("P3", 11, 12), ("P4", 12, 16)
    ]
    assert rows["P1"]["completion_time"] == 7
    assert rows["P2"]["turnaround_time"] == 9
    assert rows["P2"]["waiting_time"] == 5
    assert result["metrics"]["average_waiting_time"] == pytest.approx(4.75)


def test_sjf_is_non_preemptive_and_selects_shortest_available_job():
    result = schedule(example_processes(), "sjf")
    assert [(s["pid"], s["start"], s["end"]) for s in result["gantt"]] == [
        ("P1", 0, 7), ("P3", 7, 8), ("P2", 8, 12), ("P4", 12, 16)
    ]
    rows = {row["pid"]: row for row in result["processes"]}
    assert rows["P3"]["waiting_time"] == 3


def test_round_robin_respects_quantum_and_arrival_order():
    result = schedule([Process("P1", 0, 5), Process("P2", 1, 3)], "rr", 2)
    assert [(s["pid"], s["start"], s["end"]) for s in result["gantt"]] == [
        ("P1", 0, 2), ("P2", 2, 4), ("P1", 4, 6), ("P2", 6, 7), ("P1", 7, 8)
    ]
    rows = {row["pid"]: row for row in result["processes"]}
    assert rows["P1"]["completion_time"] == 8
    assert rows["P1"]["turnaround_time"] == 8
    assert rows["P1"]["waiting_time"] == 3


def test_pre_arrival_idle_is_shown_in_gantt_but_outside_elapsed_metrics():
    result = schedule([Process("P1", 3, 2)], "fcfs")
    assert result["gantt"] == [
        {"pid": None, "start": 0, "end": 3, "duration": 3},
        {"pid": "P1", "start": 3, "end": 5, "duration": 2},
    ]
    assert result["metrics"]["elapsed_time"] == pytest.approx(2)
    assert result["metrics"]["idle_time"] == pytest.approx(0)
    assert result["metrics"]["cpu_utilization"] == pytest.approx(100)
    assert result["metrics"]["throughput"] == pytest.approx(0.5)


def test_round_robin_requires_positive_quantum():
    with pytest.raises(ValueError, match="time quantum"):
        schedule(example_processes(), "rr")
    with pytest.raises(ValueError, match="time quantum"):
        schedule(example_processes(), "rr", 0)
