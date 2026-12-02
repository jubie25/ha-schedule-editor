"""Tests for the block validation."""

import pytest

from custom_components.schedule_editor.validation import (
    BlockValidationError,
    TemperatureLimits,
    format_time,
    normalize_day,
    parse_time,
)

LIMITS = TemperatureLimits(5.0, 30.0)


def test_parse_and_format() -> None:
    """Times round-trip, 24:00 only as end."""
    assert parse_time("6:05", allow_end_of_day=False) == 6 * 3600 + 5 * 60
    assert parse_time("23:59:59", allow_end_of_day=False) == 86399
    assert parse_time("24:00", allow_end_of_day=True) == 86400
    assert format_time(86400) == "24:00:00"
    with pytest.raises(BlockValidationError):
        parse_time("24:00", allow_end_of_day=False)
    with pytest.raises(BlockValidationError):
        parse_time("24:30", allow_end_of_day=True)
    with pytest.raises(BlockValidationError):
        parse_time(700, allow_end_of_day=True)


def test_normalize_sorts_and_keeps_data() -> None:
    """Blocks are sorted, touching blocks are fine, data stays."""
    result = normalize_day(
        [
            {"from": "12:00", "to": "24:00", "data": {"preheat": True}},
            {"from": "06:00", "to": "12:00", "data": {"temperature": 21}},
        ],
        LIMITS,
    )
    assert result == [
        {"from": "06:00:00", "to": "12:00:00", "data": {"temperature": 21}},
        {"from": "12:00:00", "to": "24:00:00", "data": {"preheat": True}},
    ]


def test_empty_data_dropped() -> None:
    """An empty data dict is not stored."""
    assert normalize_day([{"from": "06:00", "to": "07:00", "data": {}}], LIMITS) == [
        {"from": "06:00:00", "to": "07:00:00"}
    ]


def test_boolean_is_no_temperature() -> None:
    """True is an int in Python but no temperature."""
    with pytest.raises(BlockValidationError) as err:
        normalize_day(
            [{"from": "06:00", "to": "07:00", "data": {"temperature": True}}], LIMITS
        )
    assert err.value.key == "invalid_temperature"


def test_too_many_blocks() -> None:
    """The number of blocks per day is limited."""
    blocks = [
        {"from": format_time(i * 1200), "to": format_time(i * 1200 + 600)}
        for i in range(49)
    ]
    with pytest.raises(BlockValidationError) as err:
        normalize_day(blocks, LIMITS)
    assert err.value.key == "too_many_blocks"


@pytest.mark.parametrize("value", [True, False, "on", "No", 0, 45, 720, 90.5])
def test_preheat_accepted(value: object) -> None:
    """Values RoomMind understands for preheat are kept."""
    result = normalize_day(
        [{"from": "06:00", "to": "07:00", "data": {"preheat": value}}], LIMITS
    )
    assert result[0]["data"] == {"preheat": value}


@pytest.mark.parametrize("value", [-5, 721, "soon", float("inf"), [30]])
def test_preheat_refused(value: object) -> None:
    """Anything else is refused."""
    with pytest.raises(BlockValidationError) as err:
        normalize_day(
            [{"from": "06:00", "to": "07:00", "data": {"preheat": value}}], LIMITS
        )
    assert err.value.key == "invalid_preheat"
