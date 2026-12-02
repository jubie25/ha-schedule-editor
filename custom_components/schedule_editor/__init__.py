"""Schedule Editor: let non-admin users edit selected schedule helpers."""

from __future__ import annotations

import asyncio
import logging
from pathlib import Path
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import ATTR_ENTITY_ID
from homeassistant.core import (
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
)
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import (
    ATTR_REVISION,
    CARD_FILENAME,
    CONF_ENTITIES,
    CONF_MAX_TEMP,
    CONF_MIN_TEMP,
    CONF_TEMP_STEP,
    DEFAULT_MAX_TEMP,
    DEFAULT_MIN_TEMP,
    DEFAULT_TEMP_STEP,
    DOMAIN,
    FRONTEND_URL_BASE,
    SERVICE_GET,
    SERVICE_SET,
    VERSION,
    WEEKDAYS,
)
from .schedule_store import (
    ScheduleStoreError,
    async_update_week,
    get_storage_collection,
    revision_of,
    storage_item_id,
    week_of,
)
from .validation import BlockValidationError, TemperatureLimits, normalize_day

try:  # Home Assistant 2026.x replaced voluptuous with probatio
    import probatio as vol
except ImportError:  # pragma: no cover - older Home Assistant
    import voluptuous as vol

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

GET_SCHEMA = vol.Schema({vol.Required(ATTR_ENTITY_ID): cv.entity_ids})
SET_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_ENTITY_ID): cv.entity_id,
        vol.Optional(ATTR_REVISION): cv.string,
        **{vol.Optional(day): vol.Any(list, None) for day in WEEKDAYS},
    }
)

_DATA_FRONTEND = f"{DOMAIN}_frontend_registered"
_DATA_LOCKS = f"{DOMAIN}_locks"


def _entry(hass: HomeAssistant) -> ConfigEntry:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="not_configured"
        )
    return entries[0]


def _settings(entry: ConfigEntry) -> dict[str, Any]:
    options = {**entry.data, **entry.options}
    return {
        CONF_ENTITIES: list(options.get(CONF_ENTITIES, [])),
        CONF_MIN_TEMP: float(options.get(CONF_MIN_TEMP, DEFAULT_MIN_TEMP)),
        CONF_MAX_TEMP: float(options.get(CONF_MAX_TEMP, DEFAULT_MAX_TEMP)),
        CONF_TEMP_STEP: float(options.get(CONF_TEMP_STEP, DEFAULT_TEMP_STEP)),
    }


def _store_error(err: ScheduleStoreError) -> HomeAssistantError:
    # A helper that is not UI-managed is a user error, a missing collection is not.
    cls = ServiceValidationError if err.key == "not_editable" else HomeAssistantError
    return cls(
        translation_domain=DOMAIN,
        translation_key=err.key,
        translation_placeholders=err.placeholders,
    )


async def _async_get(call: ServiceCall) -> ServiceResponse:
    """Return schedules in storage format plus whether the caller may edit them."""
    hass = call.hass
    settings = _settings(_entry(hass))
    try:
        collection = get_storage_collection(hass)
    except ScheduleStoreError as err:
        raise _store_error(err) from err

    schedules: dict[str, Any] = {}
    for entity_id in call.data[ATTR_ENTITY_ID]:
        state = hass.states.get(entity_id)
        if not entity_id.startswith("schedule.") or state is None:
            raise ServiceValidationError(
                translation_domain=DOMAIN,
                translation_key="unknown_entity",
                translation_placeholders={"entity_id": entity_id},
            )
        item_id = storage_item_id(hass, entity_id)
        item = collection.data.get(item_id) if item_id else None
        if item is None:
            # YAML schedule: readable through the core service, never editable.
            response = await hass.services.async_call(
                "schedule",
                "get_schedule",
                {ATTR_ENTITY_ID: entity_id},
                blocking=True,
                return_response=True,
            )
            week = _yaml_week((response or {}).get(entity_id, {}))
            schedules[entity_id] = {
                "name": state.name,
                "editable": False,
                "allowed": False,
                "revision": None,
                **week,
            }
            continue
        schedules[entity_id] = {
            "name": item.get("name", state.name),
            "editable": True,
            "allowed": entity_id in settings[CONF_ENTITIES],
            "revision": revision_of(item),
            **week_of(item),
        }

    return {
        # Lets an already open card notice that a newer version is installed.
        "version": VERSION,
        "schedules": schedules,
        "limits": {
            "min_temp": settings[CONF_MIN_TEMP],
            "max_temp": settings[CONF_MAX_TEMP],
            "temp_step": settings[CONF_TEMP_STEP],
            "unit": hass.config.units.temperature_unit,
        },
    }


def _yaml_week(raw: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
    """Convert get_schedule output (time objects) to the storage string format."""
    week: dict[str, list[dict[str, Any]]] = {}
    for day in WEEKDAYS:
        blocks = []
        for block in raw.get(day) or []:
            end = str(block["to"])
            if end.startswith("23:59:59.9"):
                end = "24:00:00"
            item: dict[str, Any] = {"from": str(block["from"])[:8], "to": end[:8]}
            if block.get("data"):
                item["data"] = dict(block["data"])
            blocks.append(item)
        week[day] = blocks
    return week


async def _async_set(call: ServiceCall) -> ServiceResponse:
    """Validate and write the given days to a whitelisted schedule helper."""
    hass = call.hass
    settings = _settings(_entry(hass))
    entity_id: str = call.data[ATTR_ENTITY_ID]

    if entity_id not in settings[CONF_ENTITIES]:
        raise ServiceValidationError(
            translation_domain=DOMAIN,
            translation_key="entity_not_allowed",
            translation_placeholders={"entity_id": entity_id},
        )

    limits = TemperatureLimits(settings[CONF_MIN_TEMP], settings[CONF_MAX_TEMP])
    days: dict[str, list[dict[str, Any]]] = {}
    for day in WEEKDAYS:
        if day not in call.data:
            continue
        try:
            days[day] = normalize_day(call.data[day] or [], limits)
        except BlockValidationError as err:
            raise ServiceValidationError(
                translation_domain=DOMAIN,
                translation_key=err.key,
                translation_placeholders={"day": day, **err.placeholders},
            ) from err
    if not days:
        raise ServiceValidationError(
            translation_domain=DOMAIN, translation_key="no_days"
        )

    locks: dict[str, asyncio.Lock] = hass.data.setdefault(_DATA_LOCKS, {})
    async with locks.setdefault(entity_id, asyncio.Lock()):
        try:
            item_id = storage_item_id(hass, entity_id)
            if item_id is None:
                raise ScheduleStoreError("not_editable")
            current = get_storage_collection(hass).data[item_id]
            expected = call.data.get(ATTR_REVISION)
            if expected is not None and expected != revision_of(current):
                raise ServiceValidationError(
                    translation_domain=DOMAIN,
                    translation_key="revision_mismatch",
                    translation_placeholders={"entity_id": entity_id},
                )
            updated = await async_update_week(hass, item_id, days)
        except ScheduleStoreError as err:
            raise _store_error(err) from err
        except (ServiceValidationError, HomeAssistantError):
            raise
        except Exception as err:
            _LOGGER.exception("Writing %s failed", entity_id)
            raise HomeAssistantError(
                translation_domain=DOMAIN,
                translation_key="update_failed",
                translation_placeholders={"entity_id": entity_id},
            ) from err

    user_name = "unknown"
    if call.context.user_id and (
        user := await hass.auth.async_get_user(call.context.user_id)
    ):
        user_name = user.name or user.id
    _LOGGER.info(
        "%s updated by %s (%s)", entity_id, user_name, ", ".join(sorted(days))
    )
    return {"revision": revision_of(updated)}


async def _async_register_frontend(hass: HomeAssistant) -> None:
    """Serve the bundled card and load it on every dashboard."""
    if hass.data.get(_DATA_FRONTEND):
        return
    # Imported here: these pull in the http/frontend components.
    from homeassistant.components.frontend import add_extra_js_url  # noqa: PLC0415
    from homeassistant.components.http import StaticPathConfig  # noqa: PLC0415

    path = Path(__file__).parent / "frontend" / CARD_FILENAME
    url = f"{FRONTEND_URL_BASE}/{CARD_FILENAME}"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(url, str(path), cache_headers=False)]
    )
    add_extra_js_url(hass, f"{url}?v={VERSION}")
    hass.data[_DATA_FRONTEND] = True


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the services."""
    hass.services.async_register(
        DOMAIN,
        SERVICE_GET,
        _async_get,
        schema=GET_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_SET,
        _async_set,
        schema=SET_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Schedule Editor from a config entry."""
    # Options are read on every service call, so no update listener is needed.
    if getattr(hass, "http", None) is not None:
        await _async_register_frontend(hass)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry."""
    return True
