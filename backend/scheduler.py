"""Backward-compatible imports for the original scheduling module."""

from .algorithms import Algorithm, Process, Segment, schedule

__all__ = ["Algorithm", "Process", "Segment", "schedule"]
