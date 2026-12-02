"""Access to the storage collection of Home Assistant's schedule integration.

The schedule integration does not expose its storage collection publicly: only
the YAML collection lives in ``hass.data``. The collection is reachable through
the websocket command it registers (``schedule/list``), whose handler is a bound
method of ``StorageCollectionWebsocket`` holding ``storage_collection``. This is
the single place that relies on that internal detail; if it changes, the
integration fails with a clear error instead of writing anything.
"""

from __future__ import annotations

import hashlib
import inspect
import json
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.collection import DictStorageCollection

from .const import WEEKDAYS

SCHEDULE_DOMAIN = "schedule"
_WS_DATA_KEY = "websocket_api"
_WS_LIST_COMMAND = "schedule/list"


class ScheduleStoreError(Exception):
    """The schedule storage could not be accessed; carries a translation key."""

    def __init__(self, key: str, **placeholders: Any) -> None:
        """Initialize the error."""
        super().__init__(key)
        self.key = key
        self.placeholders = {k: str(v) for k, v in placeholders.items()}


def get_storage_collection(hass: HomeAssistant) -> DictStorageCollection:
    """Return the schedule integration's storage collection."""
    handlers = hass.data.get(_WS_DATA_KEY) or {}
    registered = handlers.get(_WS_LIST_COMMAND)
    if registered:
        handler = inspect.unwrap(registered[0])
        owner = getattr(handler, "__self__", None)
        collection = getattr(owner, "storage_collection", None)
        if isinstance(collection, DictStorageCollection):
            return collection
    raise ScheduleStoreError("collection_unavailable")


def storage_item_id(hass: HomeAssistant, entity_id: str) -> str | None:
    """Return the storage item id of a schedule entity, None if it is not UI-managed."""
    entry = er.async_get(hass).async_get(entity_id)
    if entry is None or entry.platform != SCHEDULE_DOMAIN:
        return None
    collection = get_storage_collection(hass)
    return entry.unique_id if entry.unique_id in collection.data else None


def week_of(item: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
    """Return the seven days of a storage item (missing days as empty lists)."""
    return {day: list(item.get(day) or []) for day in WEEKDAYS}


def revision_of(item: dict[str, Any]) -> str:
    """Return a short fingerprint of an item's content for change detection."""
    content = {
        "name": item.get("name"),
        "icon": item.get("icon"),
        **week_of(item),
    }
    raw = json.dumps(content, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(raw.encode()).hexdigest()[:16]


async def async_update_week(
    hass: HomeAssistant,
    item_id: str,
    days: dict[str, list[dict[str, Any]]],
) -> dict[str, Any]:
    """Replace the given days of a storage item, keeping name, icon and other days."""
    collection = get_storage_collection(hass)
    current = collection.data.get(item_id)
    if current is None:
        raise ScheduleStoreError("not_editable")
    # The collection's update replaces the whole item, so send everything.
    update = {key: value for key, value in current.items() if key != "id"}
    update.update(days)
    return await collection.async_update_item(item_id, update)
