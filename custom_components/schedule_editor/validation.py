"""Validation of weekly schedule blocks, independent of Home Assistant."""

from __future__ import annotations

from dataclasses import dataclass
import math
import re
from typing import Any

from .const import (
    MAX_BLOCKS_PER_DAY,
    MAX_DATA_KEY_LENGTH,
    MAX_DATA_KEYS,
    MAX_DATA_STRING_LENGTH,
    MAX_PREHEAT_MINUTES,
    PREHEAT_KEY,
    PREHEAT_WORDS,
    TEMPERATURE_KEYS,
)

DAY_SECONDS = 24 * 3600
_TIME_RE = re.compile(r"^(\d{1,2}):(\d{2})(?::(\d{2}))?$")


class BlockValidationError(Exception):
    """A block list failed validation; carries a translation key and placeholders."""

    def __init__(self, key: str, **placeholders: Any) -> None:
        """Initialize the error."""
        super().__init__(key)
        self.key = key
        self.placeholders = {k: str(v) for k, v in placeholders.items()}


@dataclass(frozen=True, slots=True)
class TemperatureLimits:
    """Allowed range for temperature values in block data."""

    minimum: float
    maximum: float


def parse_time(value: Any, *, allow_end_of_day: bool) -> int:
    """Return seconds since midnight for 'HH:MM' or 'HH:MM:SS'.

    24:00 (end of day) is only accepted when allow_end_of_day is set.
    """
    if not isinstance(value, str) or not (match := _TIME_RE.match(value.strip())):
        raise BlockValidationError("invalid_time", value=value)
    hours, minutes = int(match[1]), int(match[2])
    seconds = int(match[3]) if match[3] else 0
    if hours == 24 and minutes == 0 and seconds == 0:
        if not allow_end_of_day:
            raise BlockValidationError("invalid_time", value=value)
        return DAY_SECONDS
    if hours > 23 or minutes > 59 or seconds > 59:
        raise BlockValidationError("invalid_time", value=value)
    return hours * 3600 + minutes * 60 + seconds


def format_time(seconds: int) -> str:
    """Return the storage format 'HH:MM:SS' (24:00:00 for end of day)."""
    hours, rest = divmod(seconds, 3600)
    minutes, secs = divmod(rest, 60)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}"


def _validate_preheat(value: Any) -> None:
    """RoomMind reads preheat as true/false (or on/off/yes/no) or a lead in minutes."""
    if isinstance(value, bool):
        return
    if isinstance(value, str) and value.strip().lower() in PREHEAT_WORDS:
        return
    if (
        isinstance(value, (int, float))
        and math.isfinite(value)
        and 0 <= value <= MAX_PREHEAT_MINUTES
    ):
        return
    raise BlockValidationError("invalid_preheat", value=value, max=MAX_PREHEAT_MINUTES)


def _validate_data(data: Any, limits: TemperatureLimits) -> dict[str, Any]:
    if not isinstance(data, dict):
        raise BlockValidationError("invalid_data")
    if len(data) > MAX_DATA_KEYS:
        raise BlockValidationError("invalid_data")
    result: dict[str, Any] = {}
    for key, value in data.items():
        if not isinstance(key, str) or not key or len(key) > MAX_DATA_KEY_LENGTH:
            raise BlockValidationError("invalid_data")
        if key in TEMPERATURE_KEYS:
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise BlockValidationError("invalid_temperature", value=value)
            if not math.isfinite(value) or not (
                limits.minimum <= value <= limits.maximum
            ):
                raise BlockValidationError(
                    "temperature_out_of_range",
                    value=value,
                    min=limits.minimum,
                    max=limits.maximum,
                )
        elif key == PREHEAT_KEY:
            _validate_preheat(value)
        elif isinstance(value, str):
            if len(value) > MAX_DATA_STRING_LENGTH:
                raise BlockValidationError("invalid_data")
        elif isinstance(value, float):
            if not math.isfinite(value):
                raise BlockValidationError("invalid_data")
        elif not isinstance(value, (bool, int)):
            raise BlockValidationError("invalid_data")
        result[key] = value
    return result


def normalize_day(blocks: Any, limits: TemperatureLimits) -> list[dict[str, Any]]:
    """Validate one day's blocks and return them sorted in storage format.

    Each block is {"from": time, "to": time, "data": {...}?}. Blocks must not
    overlap (touching is fine) and "to" must be after "from"; "to" may be 24:00.
    """
    if not isinstance(blocks, list):
        raise BlockValidationError("invalid_blocks")
    if len(blocks) > MAX_BLOCKS_PER_DAY:
        raise BlockValidationError("too_many_blocks", max=MAX_BLOCKS_PER_DAY)

    parsed: list[tuple[int, int, dict[str, Any] | None]] = []
    for block in blocks:
        if not isinstance(block, dict) or not {"from", "to"} <= block.keys():
            raise BlockValidationError("invalid_blocks")
        if block.keys() - {"from", "to", "data"}:
            raise BlockValidationError("invalid_blocks")
        start = parse_time(block["from"], allow_end_of_day=False)
        end = parse_time(block["to"], allow_end_of_day=True)
        if end <= start:
            raise BlockValidationError(
                "end_before_start", start=block["from"], end=block["to"]
            )
        data = block.get("data")
        parsed.append(
            (start, end, _validate_data(data, limits) if data is not None else None)
        )

    parsed.sort(key=lambda item: item[0])
    previous_end: int | None = None
    result: list[dict[str, Any]] = []
    for start, end, data in parsed:
        if previous_end is not None and start < previous_end:
            raise BlockValidationError(
                "overlap", start=format_time(start), end=format_time(previous_end)
            )
        previous_end = end
        item: dict[str, Any] = {"from": format_time(start), "to": format_time(end)}
        if data:
            item["data"] = data
        result.append(item)
    return result
