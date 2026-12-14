"""Metric calculations shared by every scheduling algorithm."""


def calculate_metrics(process_results: list[dict], segments: list, completion: dict, processes: list) -> dict:
    count = len(process_results)
    first_arrival = min(process.arrival_time for process in processes)
    final_completion = max(completion.values())
    elapsed = final_completion - first_arrival
    busy = sum(process.burst_time for process in processes)
    # Measure idle time only within the same interval used for elapsed time.
    idle = sum(max(0.0, min(segment.end, final_completion) - max(segment.start, first_arrival))
               for segment in segments if segment.pid is None)
    return {
        "process_count": count,
        "busy_time": busy,
        "idle_time": idle,
        "elapsed_time": elapsed,
        "cpu_utilization": busy / elapsed * 100 if elapsed else 0.0,
        "throughput": count / elapsed if elapsed else 0.0,
        "average_waiting_time": sum(row["waiting_time"] for row in process_results) / count,
        "average_turnaround_time": sum(row["turnaround_time"] for row in process_results) / count,
        "average_response_time": sum(row["response_time"] for row in process_results) / count,
    }
