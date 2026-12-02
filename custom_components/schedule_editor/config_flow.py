"""Config flow for Schedule Editor."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_ENTITIES,
    CONF_MAX_TEMP,
    CONF_MIN_TEMP,
    CONF_TEMP_STEP,
    DEFAULT_MAX_TEMP,
    DEFAULT_MIN_TEMP,
    DEFAULT_TEMP_STEP,
    DOMAIN,
)

try:  # Home Assistant 2026.x replaced voluptuous with probatio
    import probatio as vol
except ImportError:  # pragma: no cover - older Home Assistant
    import voluptuous as vol


def _schema(values: dict[str, Any]) -> vol.Schema:
    temp = selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=-20, max=100, step=0.5, mode=selector.NumberSelectorMode.BOX
        )
    )
    return vol.Schema(
        {
            vol.Optional(
                CONF_ENTITIES, default=values.get(CONF_ENTITIES, [])
            ): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="schedule", multiple=True)
            ),
            vol.Required(
                CONF_MIN_TEMP, default=values.get(CONF_MIN_TEMP, DEFAULT_MIN_TEMP)
            ): temp,
            vol.Required(
                CONF_MAX_TEMP, default=values.get(CONF_MAX_TEMP, DEFAULT_MAX_TEMP)
            ): temp,
            vol.Required(
                CONF_TEMP_STEP, default=values.get(CONF_TEMP_STEP, DEFAULT_TEMP_STEP)
            ): selector.NumberSelector(
                selector.NumberSelectorConfig(
                    min=0.1, max=5, step=0.1, mode=selector.NumberSelectorMode.BOX
                )
            ),
        }
    )


def _errors(values: dict[str, Any]) -> dict[str, str]:
    if values[CONF_MIN_TEMP] >= values[CONF_MAX_TEMP]:
        return {CONF_MAX_TEMP: "max_below_min"}
    return {}


class ScheduleEditorConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up Schedule Editor (single instance)."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Ask for the editable schedules and temperature limits."""
        errors: dict[str, str] = {}
        if user_input is not None:
            if not (errors := _errors(user_input)):
                return self.async_create_entry(
                    title="Schedule Editor", data={}, options=user_input
                )
        return self.async_show_form(
            step_id="user", data_schema=_schema(user_input or {}), errors=errors
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """Return the options flow."""
        return ScheduleEditorOptionsFlow()


class ScheduleEditorOptionsFlow(OptionsFlow):
    """Change the editable schedules and temperature limits."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show the options form."""
        errors: dict[str, str] = {}
        if user_input is not None:
            if not (errors := _errors(user_input)):
                return self.async_create_entry(data=user_input)
        values = user_input or dict(self.config_entry.options)
        return self.async_show_form(
            step_id="init", data_schema=_schema(values), errors=errors
        )
