"""Validated API request models for the NEXORA scheduler."""
from pydantic import BaseModel, ConfigDict, Field


class ProcessInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    pid: str = Field(min_length=1, max_length=24, pattern=r"^[A-Za-z0-9_-]+$")
    arrival_time: float = Field(ge=0, le=1_000_000)
    burst_time: float = Field(gt=0, le=1_000_000)
    priority: int | None = Field(default=None, ge=0, le=100)


class SimulationInput(BaseModel):
    algorithm: str = Field(pattern=r"^(fcfs|sjf|srtf|priority_np|priority_p|rr)$")
    time_quantum: float | None = Field(default=None, gt=0, le=1_000_000)


class ComparisonInput(BaseModel):
    processes: list[ProcessInput] | None = Field(default=None, max_length=100)
    time_quantum: float = Field(default=2, gt=0, le=1_000_000)
