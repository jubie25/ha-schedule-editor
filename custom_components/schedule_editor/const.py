"""Constants for the Schedule Editor integration."""

from typing import Final

DOMAIN: Final = "schedule_editor"
VERSION: Final = "0.3.0"

CONF_ENTITIES: Final = "entities"
CONF_MIN_TEMP: Final = "min_temp"
CONF_MAX_TEMP: Final = "max_temp"
CONF_TEMP_STEP: Final = "temp_step"

DEFAULT_MIN_TEMP: Final = 5.0
DEFAULT_MAX_TEMP: Final = 30.0
DEFAULT_TEMP_STEP: Final = 0.5

SERVICE_GET: Final = "get"
SERVICE_SET: Final = "set"

ATTR_REVISION: Final = "revision"

WEEKDAYS: Final = (
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
)

# Block data keys that carry a target temperature (as read by RoomMind).
TEMPERATURE_KEYS: Final = ("temperature", "heat_temperature", "cool_temperature")

# Block data key RoomMind reads for pre-heating: true/false or the longest lead in minutes.
PREHEAT_KEY: Final = "preheat"
PREHEAT_WORDS: Final = ("true", "on", "yes", "false", "off", "no")
MAX_PREHEAT_MINUTES: Final = 720

MAX_BLOCKS_PER_DAY: Final = 48
MAX_DATA_KEYS: Final = 16
MAX_DATA_KEY_LENGTH: Final = 64
MAX_DATA_STRING_LENGTH: Final = 255

FRONTEND_URL_BASE: Final = "/schedule_editor_frontend"
CARD_FILENAME: Final = "schedule-editor-card.js"
