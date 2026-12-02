"""Tests for the schedule_editor.get and schedule_editor.set actions."""

from typing import Any

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from custom_components.schedule_editor.const import DOMAIN, VERSION


async def _get(hass: HomeAssistant, *entity_ids: str) -> dict[str, Any]:
    return await hass.services.async_call(
        DOMAIN,
        "get",
        {"entity_id": list(entity_ids)},
        blocking=True,
        return_response=True,
    )


async def _set(hass: HomeAssistant, **data: Any) -> dict[str, Any]:
    return await hass.services.async_call(
        DOMAIN, "set", data, blocking=True, return_response=True
    )


async def _core_schedule(hass: HomeAssistant, entity_id: str) -> dict[str, Any]:
    response = await hass.services.async_call(
        "schedule",
        "get_schedule",
        {"entity_id": entity_id},
        blocking=True,
        return_response=True,
    )
    return response[entity_id]


async def test_get_storage_and_yaml(
    hass: HomeAssistant, setup_integration: Any
) -> None:
    """Storage helpers come back in storage format, YAML helpers read-only."""
    result = await _get(hass, "schedule.early", "schedule.late", "schedule.yaml_plan")
    early = result["schedules"]["schedule.early"]
    assert early["editable"] is True
    assert early["allowed"] is True
    assert early["revision"]
    assert early["monday"][1] == {
        "from": "17:00:00",
        "to": "24:00:00",
        "data": {"heat_temperature": 21.5, "preheat": 30},
    }
    late = result["schedules"]["schedule.late"]
    assert late["editable"] is True
    assert late["allowed"] is False
    yaml_plan = result["schedules"]["schedule.yaml_plan"]
    assert yaml_plan["editable"] is False
    assert yaml_plan["allowed"] is False
    assert yaml_plan["monday"] == [{"from": "07:00:00", "to": "24:00:00"}]
    assert result["limits"]["min_temp"] == 5.0
    assert result["version"] == VERSION


async def test_set_replaces_given_days_only(
    hass: HomeAssistant, setup_integration: Any
) -> None:
    """Given days are replaced, other days, name and icon stay."""
    before = await _get(hass, "schedule.early")
    revision = before["schedules"]["schedule.early"]["revision"]

    result = await _set(
        hass,
        entity_id="schedule.early",
        revision=revision,
        monday=[
            {"from": "17:00", "to": "24:00", "data": {"heat_temperature": 22}},
            {"from": "05:30", "to": "07:00"},
        ],
        tuesday=[],
    )
    await hass.async_block_till_done()
    assert result["revision"] != revision

    after = (await _get(hass, "schedule.early"))["schedules"]["schedule.early"]
    assert after["name"] == "Early"
    assert after["monday"] == [
        {"from": "05:30:00", "to": "07:00:00"},
        {"from": "17:00:00", "to": "24:00:00", "data": {"heat_temperature": 22}},
    ]
    assert after["tuesday"] == []
    assert after["sunday"] == [{"from": "08:00:00", "to": "22:00:00"}]
    assert after["revision"] == result["revision"]

    # The entity (what RoomMind reads) follows immediately.
    core = await _core_schedule(hass, "schedule.early")
    assert str(core["monday"][0]["from"]) == "05:30:00"
    assert core["monday"][1]["data"] == {"heat_temperature": 22}
    state = hass.states.get("schedule.early")
    assert state.attributes["icon"] == "mdi:weather-sunset-up"


async def test_set_not_whitelisted(hass: HomeAssistant, setup_integration: Any) -> None:
    """Helpers missing from the options are refused."""
    with pytest.raises(ServiceValidationError) as err:
        await _set(hass, entity_id="schedule.late", monday=[])
    assert err.value.translation_key == "entity_not_allowed"


async def test_set_yaml_refused(hass: HomeAssistant, setup_integration: Any) -> None:
    """YAML helpers cannot be written even when whitelisted."""
    with pytest.raises(ServiceValidationError) as err:
        await _set(hass, entity_id="schedule.yaml_plan", monday=[])
    assert err.value.translation_key == "not_editable"


@pytest.mark.parametrize(
    ("blocks", "key"),
    [
        ([{"from": "08:00", "to": "07:00"}], "end_before_start"),
        ([{"from": "06:00", "to": "09:00"}, {"from": "08:00", "to": "10:00"}], "overlap"),
        ([{"from": "24:00", "to": "24:00"}], "invalid_time"),
        ([{"from": "6 Uhr", "to": "07:00"}], "invalid_time"),
        ([{"from": "06:00"}], "invalid_blocks"),
        ([{"from": "06:00", "to": "07:00", "x": 1}], "invalid_blocks"),
        (
            [{"from": "06:00", "to": "07:00", "data": {"heat_temperature": 40}}],
            "temperature_out_of_range",
        ),
        (
            [{"from": "06:00", "to": "07:00", "data": {"temperature": "warm"}}],
            "invalid_temperature",
        ),
        ([{"from": "06:00", "to": "07:00", "data": {"x": [1]}}], "invalid_data"),
    ],
)
async def test_set_validation(
    hass: HomeAssistant, setup_integration: Any, blocks: list, key: str
) -> None:
    """Invalid blocks are refused with a translated reason, nothing is written."""
    before = await _get(hass, "schedule.early")
    with pytest.raises(ServiceValidationError) as err:
        await _set(hass, entity_id="schedule.early", monday=blocks)
    assert err.value.translation_key == key
    after = await _get(hass, "schedule.early")
    assert after == before


async def test_set_revision_mismatch(
    hass: HomeAssistant, setup_integration: Any
) -> None:
    """A stale revision is refused."""
    with pytest.raises(ServiceValidationError) as err:
        await _set(hass, entity_id="schedule.early", revision="stale", monday=[])
    assert err.value.translation_key == "revision_mismatch"


async def test_set_without_days(hass: HomeAssistant, setup_integration: Any) -> None:
    """At least one day is required."""
    with pytest.raises(ServiceValidationError) as err:
        await _set(hass, entity_id="schedule.early")
    assert err.value.translation_key == "no_days"


async def test_options_change_applies_immediately(
    hass: HomeAssistant, setup_integration: Any
) -> None:
    """Whitelist changes take effect without a reload."""
    hass.config_entries.async_update_entry(
        setup_integration,
        options={**setup_integration.options, "entities": ["schedule.late"]},
    )
    await _set(hass, entity_id="schedule.late", friday=[{"from": "10:00", "to": "11:00"}])
    with pytest.raises(ServiceValidationError):
        await _set(hass, entity_id="schedule.early", friday=[])


async def test_not_configured(hass: HomeAssistant, setup_schedules: None) -> None:
    """Without a config entry the actions report that clearly."""
    from homeassistant.setup import async_setup_component

    assert await async_setup_component(hass, DOMAIN, {})
    with pytest.raises(ServiceValidationError) as err:
        await _set(hass, entity_id="schedule.early", monday=[])
    assert err.value.translation_key == "not_configured"
