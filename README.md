# Schedule Editor

Version 0.4.1

Let residents edit Home Assistant **schedule helpers** (`schedule.*`) from the dashboard — without admin rights.

Home Assistant only lets administrators change schedule helpers (Settings → Helpers). This repository adds:

- an **integration** (`schedule_editor`) with the actions `schedule_editor.get` and `schedule_editor.set`. Actions can be called by every logged-in user; the integration only writes to schedules you enabled in its options and validates everything before writing.
- a **Lovelace card** (`custom:schedule-editor-card`) with a week grid for desktop and a day view for phones. It is served and loaded by the integration — no separate frontend resource needed.

It was built for [RoomMind](https://github.com/snazzybean/roommind) heating schedules, including its schedule selector (shift model: early/late schedule switched by an `input_boolean`), but works with any schedule helper.

<img src="https://raw.githubusercontent.com/jubie25/ha-schedule-editor/main/screenshots/card1.png" alt="Card on a phone: day chips, day bar and block list" width="360">

*Phone layout with auto save.*

## Features

- Week grid: drag on free space to create a block, drag a block to move it, drag its edges to resize. Snaps to a configurable step (default 15 min).
- Block dialog with exact start/end times (24:00 allowed) and a per-block temperature choice: **Comfort** (no temperature key, RoomMind uses the room's comfort target) or an **own temperature**.
- Phone layout: day chips with a mini overview, a large day bar, block list, bottom-sheet dialog.
- Copy a day to other days (Mon–Fri, weekend, all), clear a day, keyboard support (arrows move, Shift+arrows resize, Enter opens, Delete removes).
- Several schedules as tabs; with a selector entity the currently active one is marked (same rule as RoomMind: `input_boolean` off → 1st, on → 2nd; `input_number` is 1-based).
- Changes are collected and saved explicitly (Save / Discard), or, with `auto_save: true`, saved automatically right after each change, with an Undo button. Concurrent edits are detected via a revision; nothing is overwritten silently.
- Per-block pre-heating for RoomMind (`preheat`): *Room setting*, *Always*, *Limited* (at most N minutes before the block) or *Never*. The dialog explains each choice and shows whether the room's RoomMind switch "Pre-heat before schedule blocks" is currently on or off.
- Other block data the card does not edit is preserved.

<p>
  <img src="https://raw.githubusercontent.com/jubie25/ha-schedule-editor/main/screenshots/edit_block1.png" alt="Block dialog: Comfort, pre-heating Always" width="270">
  <img src="https://raw.githubusercontent.com/jubie25/ha-schedule-editor/main/screenshots/edit_block2.png" alt="Block dialog: own temperature, pre-heating Limited" width="270">
  <img src="https://raw.githubusercontent.com/jubie25/ha-schedule-editor/main/screenshots/copy1.png" alt="Copy a day to other days" width="270">
</p>

*Block dialog (Comfort or own temperature, pre-heating) and copying a day.*

- English UI by default, German selectable (`language: de`, or `auto` to follow the user's language).
- After an update the card notices the newer installed version and offers a "Reload page" button. After the first installation reload the browser (or the companion app) once so the card appears in the card picker.

## Requirements

- Home Assistant 2025.1 or newer (developed and tested against 2026.11).
- The schedules must be created in the UI (storage helpers). Schedules defined in YAML are shown read-only.

## Installation

### HACS (custom repository)

1. HACS → ⋮ → *Custom repositories* → add `https://github.com/jubie25/ha-schedule-editor`, category **Integration**.
2. Install **Schedule Editor**, restart Home Assistant.
3. Settings → Devices & services → *Add integration* → **Schedule Editor**.

### Manual

Copy `custom_components/schedule_editor` to `/config/custom_components/`, restart, then add the integration as above.

## Integration options

| Option | Description |
| --- | --- |
| Editable schedules | Schedule helpers every user may change. Everything else is refused. |
| Lowest / highest block temperature | Allowed range for `temperature`, `heat_temperature` and `cool_temperature` in block data (system unit). Default 5–30. |
| Temperature step | Step of the +/− buttons in the card. Default 0.5. |

Options take effect immediately, no reload needed.

## Card

The card is loaded automatically once the integration is set up. Add it via the card picker (*Schedule Editor Card*) or in YAML:

```yaml
type: custom:schedule-editor-card
title: Living room
entities:
  - schedule.living_room
```

Shift model with two schedules and the RoomMind schedule selector:

```yaml
type: custom:schedule-editor-card
title: Living room
language: de
selector: input_boolean.living_room_late_shift
entities:
  - entity: schedule.living_room_early
    name: Early shift
  - entity: schedule.living_room_late
    name: Late shift
```

| Key | Default | Description |
| --- | --- | --- |
| `entities` | — | Schedule entities, one tab each. Strings or `{entity, name}` objects (custom tab names need YAML). `entity:` for a single schedule also works. |
| `title` | "Heating schedule" | Card title. Set `""` to hide. |
| `selector` | — | `input_boolean` / `input_number` that selects the active schedule (as configured in RoomMind). Marks the active tab and opens it initially. |
| `language` | `en` | `en`, `de` or `auto`. |
| `slot_minutes` | `15` | Snap step for dragging (must divide 1440). Exact times can always be set in the block dialog. |
| `cooling` | `false` | Also show a cooling temperature per block (`cool_temperature`). |
| `preheat` | `true` | Offer the pre-heating choice in the block dialog (shown when RoomMind is installed or the block already sets `preheat`). `false` hides it. |
| `auto_save` | `false` | Save each change automatically (after a pause of under a second) instead of showing Save / Discard. An Undo button steps back through the last 20 changes and saves again. If saving fails, Save / Discard come back. |
| `no_block` | `auto` | What the legend says happens outside blocks: `auto` reads RoomMind's global setting ("outside the schedule": eco or off) and re-reads it every minute, `eco`, `off`, or `none` for a neutral "No block". |

### Limiting who sees the card

Until a per-user restriction exists in the integration, use the card's visibility setting: in the card editor open the *Visibility* tab and add a *User* condition, or in YAML:

```yaml
type: custom:schedule-editor-card
entities:
  - schedule.living_room_early
  - schedule.living_room_late
selector: input_boolean.living_room_late_shift
visibility:
  - condition: user
    users:
      - 0123456789abcdef0123456789abcdef  # user id (Settings → People → Users)
```

This hides the card for everyone else, which is enough for a household. It is not an access control: a user who knows the action can still call `schedule_editor.set` for every enabled schedule, e.g. from the developer tools (available to admins only) or via the REST/WebSocket API with a token.

### How temperatures are stored

Like RoomMind's own editor: an own temperature is written as `heat_temperature` (plus `cool_temperature` with `cooling: true`). Choosing *Comfort* removes all temperature keys. A plain `temperature` key on an existing block is converted when you edit its temperature. Other data keys stay untouched.

## Actions

### `schedule_editor.get`

```yaml
action: schedule_editor.get
data:
  entity_id: [schedule.living_room_early, schedule.living_room_late]
response_variable: result
```

Returns per entity `name`, `editable` (UI-managed), `allowed` (enabled in the options), `revision` and the seven days in storage format (`"HH:MM:SS"`, end of day as `"24:00:00"`), plus the temperature `limits`.

### `schedule_editor.set`

```yaml
action: schedule_editor.set
data:
  entity_id: schedule.living_room_early
  monday:
    - from: "05:30"
      to: "07:00"
    - from: "13:30"
      to: "24:00"
      data:
        heat_temperature: 21.5
  tuesday: []
```

Only the given days are replaced; name, icon and the other days stay. Optional `revision` (from `get`) makes the call fail if the schedule was changed in the meantime.

Validation: entity must be enabled and UI-managed; times `HH:MM[:SS]`, `to` after `from`, `24:00` only as end; no overlaps (touching is fine); at most 48 blocks per day; block data only simple values (max. 16 keys); temperatures numeric and within the configured range; `preheat` true/false (on/off/yes/no) or 0–720 minutes. Every successful change is logged with the user name (`custom_components.schedule_editor`, level info).

## How it works

Home Assistant has no public action to write schedule helpers; the UI uses the admin-only websocket command `schedule/update`. The integration writes through the same storage collection the UI uses, so the entity, its state and everything reading it update instantly. RoomMind calls `schedule.get_schedule` on every cycle and needs no reload.

The schedule integration does not publish its storage collection. Schedule Editor reaches it through the websocket handler registered for `schedule/list` (`schedule_store.py`). This is the only internal detail it relies on; if a Home Assistant update changes it, the actions fail with a clear error ("schedule storage could not be accessed") instead of writing anything.

### Security model

- Calling actions requires a logged-in user; there is no per-user restriction yet — every user may edit the enabled schedules. See [Limiting who sees the card](#limiting-who-sees-the-card) for the interim workaround.
- Only whitelisted, UI-managed schedule helpers can be written; input is fully validated before anything is stored.
- Reading (`get`) works for any schedule helper; that is no more than `schedule.get_schedule` already offers.

## Development

```bash
pip install -r requirements_test.txt
pytest
```

Card browser test (headless Chrome, mocked Home Assistant): `tests/frontend/run.sh`, see [tests/frontend/README.md](tests/frontend/README.md).

CI runs hassfest, the HACS validation, the Python tests and the card test. The card is plain JavaScript without a build step: `custom_components/schedule_editor/frontend/schedule-editor-card.js`.

The integration icon (`brand/icon.png` 256 px, `brand/icon@2x.png` 512 px) is rendered from `docs/icon.svg`.

## License

MIT
