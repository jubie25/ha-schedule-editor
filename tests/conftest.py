"""Fixtures for Schedule Editor tests."""

from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component

from custom_components.schedule_editor.const import DOMAIN

WEEK_EMPTY = {
    day: []
    for day in (
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
    )
}


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations: Any) -> None:
    """Enable loading custom integrations in all tests."""


@pytest.fixture
def expected_lingering_timers() -> bool:
    """Allow the timers of core schedule entities at teardown.

    Each schedule entity tracks its next on/off change with a point-in-time
    listener. The schedule integration has no config entry, so it is never
    unloaded and these timers remain when the test ends. They do not come
    from this integration.
    """
    return True


@pytest.fixture
def schedule_items() -> list[dict[str, Any]]:
    """UI-managed schedule helpers in storage."""
    return [
        {
            "id": "early",
            "name": "Early",
            "icon": "mdi:weather-sunset-up",
            **WEEK_EMPTY,
            "monday": [
                {"from": "06:00:00", "to": "08:00:00"},
                {
                    "from": "17:00:00",
                    "to": "24:00:00",
                    "data": {"heat_temperature": 21.5, "preheat": 30},
                },
            ],
            "sunday": [{"from": "08:00:00", "to": "22:00:00"}],
        },
        {"id": "late", "name": "Late", **WEEK_EMPTY},
    ]


@pytest.fixture
async def setup_schedules(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    schedule_items: list[dict[str, Any]],
) -> None:
    """Set up the schedule integration with storage and one YAML helper."""
    hass_storage["schedule"] = {
        "version": 1,
        "minor_version": 1,
        "key": "schedule",
        "data": {"items": schedule_items},
    }
    assert await async_setup_component(
        hass,
        "schedule",
        {
            "schedule": {
                "yaml_plan": {
                    "name": "YAML plan",
                    "monday": [{"from": "07:00", "to": "24:00"}],
                }
            }
        },
    )
    await hass.async_block_till_done()


@pytest.fixture
async def setup_integration(
    hass: HomeAssistant, setup_schedules: None
) -> MockConfigEntry:
    """Set up Schedule Editor with schedule.early whitelisted."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Schedule Editor",
        data={},
        options={
            "entities": ["schedule.early", "schedule.yaml_plan"],
            "min_temp": 5.0,
            "max_temp": 30.0,
            "temp_step": 0.5,
        },
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry
