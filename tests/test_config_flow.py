"""Tests for the Schedule Editor config and options flow."""

from typing import Any

from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType

from custom_components.schedule_editor.const import DOMAIN

USER_INPUT = {
    "entities": ["schedule.early"],
    "min_temp": 5.0,
    "max_temp": 30.0,
    "temp_step": 0.5,
}


async def test_user_flow(hass: HomeAssistant, setup_schedules: None) -> None:
    """The user step creates an entry with the options."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {**USER_INPUT, "min_temp": 30.0}
    )
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"max_temp": "max_below_min"}

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], USER_INPUT
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["options"] == USER_INPUT


async def test_single_instance(hass: HomeAssistant, setup_integration: Any) -> None:
    """Only one entry is allowed."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "single_instance_allowed"


async def test_options_flow(hass: HomeAssistant, setup_integration: Any) -> None:
    """The options flow changes the whitelist."""
    result = await hass.config_entries.options.async_init(setup_integration.entry_id)
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {**USER_INPUT, "entities": ["schedule.late"]}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert setup_integration.options["entities"] == ["schedule.late"]
