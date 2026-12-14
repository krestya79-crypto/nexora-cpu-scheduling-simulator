import asyncio

import httpx
import pytest

from backend.main import create_app


class ApiClient:
    def __init__(self, app):
        self.app = app

    def request(self, method, path, **kwargs):
        async def send():
            transport = httpx.ASGITransport(app=self.app)
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
                return await client.request(method, path, **kwargs)

        return asyncio.run(send())

    def get(self, path, **kwargs):
        return self.request("GET", path, **kwargs)

    def post(self, path, **kwargs):
        return self.request("POST", path, **kwargs)

    def put(self, path, **kwargs):
        return self.request("PUT", path, **kwargs)

    def delete(self, path, **kwargs):
        return self.request("DELETE", path, **kwargs)


def test_health_and_frontend_are_served():
    client = ApiClient(create_app())
    assert client.get("/api/health").json()["application"] == "NEXORA"
    page = client.get("/")
    assert page.status_code == 200
    assert "NEXORA" in page.text


def test_cors_allows_only_configured_frontend_origins(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "https://nexora.example, https://preview.example")
    client = ApiClient(create_app())
    allowed = client.request("OPTIONS", "/api/health", headers={
        "Origin": "https://nexora.example",
        "Access-Control-Request-Method": "GET",
    })
    blocked = client.request("OPTIONS", "/api/health", headers={
        "Origin": "https://unapproved.example",
        "Access-Control-Request-Method": "GET",
    })
    assert allowed.headers.get("access-control-allow-origin") == "https://nexora.example"
    assert "access-control-allow-origin" not in blocked.headers


def test_default_cors_allows_local_node_frontend(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    client = ApiClient(create_app())
    response = client.request("OPTIONS", "/api/health", headers={
        "Origin": "http://127.0.0.1:5173",
        "Access-Control-Request-Method": "GET",
    })
    assert response.headers.get("access-control-allow-origin") == "http://127.0.0.1:5173"


def test_process_crud_and_duplicate_conflict():
    client = ApiClient(create_app())
    payload = {"pid": "PX", "arrival_time": 1, "burst_time": 3, "priority": 2}
    assert client.post("/api/processes", json=payload).status_code == 201
    assert client.post("/api/processes", json=payload).status_code == 409
    payload["burst_time"] = 5
    assert client.put("/api/processes/PX", json=payload).json()["burst_time"] == 5
    assert client.delete("/api/processes/PX").status_code == 204
    assert client.delete("/api/processes/PX").status_code == 404


def test_simulation_and_comparison_api_return_computed_values():
    client = ApiClient(create_app())
    rr = client.post("/api/simulate", json={"algorithm": "rr", "time_quantum": 2})
    assert rr.status_code == 200
    assert rr.json()["algorithm"] == "rr"
    assert len(rr.json()["gantt"]) > len(rr.json()["processes"])
    assert 0 < rr.json()["metrics"]["cpu_utilization"] <= 100
    assert "first_start_time" in rr.json()["processes"][0]
    assert "idle_time" in rr.json()["metrics"]
    assert all("duration" in segment for segment in rr.json()["gantt"])
    assert rr.json()["decisions"]
    comparison = client.post("/api/compare", json={"time_quantum": 2})
    assert [row["algorithm"] for row in comparison.json()["results"]] == ["fcfs", "sjf", "srtf", "priority_np", "priority_p", "rr"]
    assert all("average_response_time" in row for row in comparison.json()["results"])


@pytest.mark.parametrize("algorithm", ["fcfs", "sjf", "srtf", "priority_np", "priority_p", "rr"])
def test_calculation_center_backend_values_are_complete_and_consistent(algorithm):
    client = ApiClient(create_app())
    payload = {"algorithm": algorithm, "time_quantum": 2 if algorithm == "rr" else None}
    result = client.post("/api/simulate", json=payload).json()
    processes = result["processes"]
    assert len(processes) == result["metrics"]["process_count"]
    for process in processes:
        assert process["turnaround_time"] == pytest.approx(process["completion_time"] - process["arrival_time"])
        assert process["waiting_time"] == pytest.approx(process["turnaround_time"] - process["burst_time"])
        assert process["response_time"] == pytest.approx(process["first_start_time"] - process["arrival_time"])
    assert result["metrics"]["average_waiting_time"] == pytest.approx(sum(row["waiting_time"] for row in processes) / len(processes))
    assert result["metrics"]["average_turnaround_time"] == pytest.approx(sum(row["turnaround_time"] for row in processes) / len(processes))
    assert result["metrics"]["average_response_time"] == pytest.approx(sum(row["response_time"] for row in processes) / len(processes))
    busy_time = sum(row["burst_time"] for row in processes)
    first_arrival = min(row["arrival_time"] for row in processes)
    elapsed_time = max(row["completion_time"] for row in processes) - first_arrival
    assert result["metrics"]["busy_time"] == pytest.approx(busy_time)
    assert result["metrics"]["elapsed_time"] == pytest.approx(elapsed_time)
    assert result["metrics"]["cpu_utilization"] == pytest.approx(busy_time / elapsed_time * 100)
    assert result["metrics"]["throughput"] == pytest.approx(len(processes) / elapsed_time)
    assert result["metrics"]["idle_time"] == pytest.approx(sum(max(0, min(row["end"], elapsed_time + first_arrival) - max(row["start"], first_arrival)) for row in result["gantt"] if row["pid"] is None))
    assert all(segment["duration"] == pytest.approx(segment["end"] - segment["start"]) for segment in result["gantt"])
    assert result["decisions"]


def test_all_six_simulation_configurations_and_optional_priority():
    client = ApiClient(create_app())
    assert client.post("/api/processes", json={"pid": "NO_PRIO", "arrival_time": 0, "burst_time": 2}).status_code == 201
    for algorithm in ("fcfs", "sjf", "srtf", "rr"):
        response = client.post("/api/simulate", json={"algorithm": algorithm, "time_quantum": 1 if algorithm == "rr" else None})
        assert response.status_code == 200
        assert "response_time" in response.json()["processes"][0]
    for algorithm in ("priority_np", "priority_p"):
        assert client.post("/api/simulate", json={"algorithm": algorithm}).status_code == 422
    assert client.post("/api/compare", json={"time_quantum": 2}).status_code == 422


def test_sample_datasets_load_and_invalid_name_is_rejected():
    client = ApiClient(create_app())
    response = client.post("/api/processes/reset/preemption")
    assert response.status_code == 200
    assert [row["pid"] for row in response.json()] == ["P1", "P2", "P3", "P4"]
    assert client.post("/api/processes/reset/not-real").status_code == 404
    for name in ("example", "priority", "sjf_srtf", "rr_quantum", "idle_gaps"):
        assert client.post(f"/api/processes/reset/{name}").status_code == 200


def test_compare_uses_submitted_snapshot_and_returns_six_full_timelines():
    client = ApiClient(create_app())
    snapshot = [{"pid": "X", "arrival_time": 4, "burst_time": 3, "priority": 2}]
    response = client.post("/api/compare", json={"processes": snapshot, "time_quantum": 1})
    assert response.status_code == 200
    body = response.json()
    assert body["input_processes"] == snapshot
    assert len(body["schedules"]) == 6
    assert all(schedule["gantt"] and schedule["processes"][0]["pid"] == "X" for schedule in body["schedules"])
    assert body["results"][0]["elapsed_time"] == pytest.approx(3)


def test_clear_process_queue_endpoint():
    client = ApiClient(create_app())
    assert client.delete("/api/processes").status_code == 204
    assert client.get("/api/processes").json() == []


def test_invalid_quantum_and_empty_queue_are_reported():
    client = ApiClient(create_app())
    assert client.post("/api/simulate", json={"algorithm": "rr"}).status_code == 422
    for process in client.get("/api/processes").json():
        client.delete(f"/api/processes/{process['pid']}")
    assert client.post("/api/simulate", json={"algorithm": "fcfs"}).status_code == 400
