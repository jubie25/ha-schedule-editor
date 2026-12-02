# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow
[Semantic Versioning](https://semver.org/).

## [0.4.1] - 2026-12-02

Update: no functional change; reloading the browser page is enough.

### Added

- Integration icon (`custom_components/schedule_editor/brand/`, shown by Home Assistant 2026.3+ and in the Marketplace); source in `docs/icon.svg`.
- Screenshots in the README.

## [0.4.0] - 2026-12-02

Update: mainly a card change; reloading the browser page is enough to use it. Restart Home Assistant when convenient so the integration reports 0.4.0.

### Added

- Card option `auto_save` (also in the visual editor): each change is saved automatically shortly after it is made,
  without Save / Discard. An *Undo* button steps back through the last changes and saves again.
  If an automatic save fails, the Save / Discard buttons come back so nothing is lost; a pending change is also saved
  when the view is left.

### Fixed

- The update notice no longer appears when the browser already runs a newer card than the integration reports
  (Home Assistant not restarted yet), where reloading would not help.

## [0.3.0] - 2026-12-02

Update: Python code changed, restart Home Assistant after installing.

### Added

- Block dialog: pre-heating per block for RoomMind (`preheat`) with the choices *Room setting* (key removed),
  *Always* (`true`), *Limited* (5–720 minutes, `preheat: <minutes>`) and *Never* (`false`). Each choice is explained;
  for *Room setting* the dialog shows whether the RoomMind switch "Pre-heat before schedule blocks" of the room(s)
  using the schedule is currently on or off.
- Card option `preheat: false` hides the pre-heating choice.
- `schedule_editor.set` validates `preheat` (true/false, on/off/yes/no, or 0–720 minutes).
- Card browser test with a mocked Home Assistant (`tests/frontend/`), also run in CI.

### Fixed

- Dialog elements marked hidden could still show because of their own `display` style.

## [0.2.0] - 2026-12-02

Update: Python code changed, restart Home Assistant after installing.

### Added

- Card option `no_block` (`auto`, `eco`, `off`, `none`). With `auto` (default) the card reads RoomMind's
  "outside the schedule" setting and shows "No block: off" or "No block: eco"; without RoomMind it shows a neutral "No block".
  RoomMind sends no change events, so the card re-reads the setting every minute and when the page becomes visible again.
- Update notice: when a newer version of the integration is installed than the card running in the browser, the card offers a "Reload page" button.
  `schedule_editor.get` now also returns `version`.

### Changed

- Legend: shorter label for own temperatures.

## [0.1.0] - 2026-12-02

### Added

- Integration `schedule_editor` with config flow (single instance) and options: editable schedules (whitelist), temperature range and step.
- Action `schedule_editor.get`: schedules in storage format with `editable`, `allowed`, `revision` and temperature limits.
- Action `schedule_editor.set`: replaces given weekdays of a whitelisted, UI-managed schedule helper; validation of times, overlaps, block data and temperatures; optional revision check; audit log entry per change.
- Lovelace card `custom:schedule-editor-card`, served and registered by the integration:
  week grid with drag to create/move/resize, block dialog with exact times and Comfort/own temperature,
  phone layout with day view and bottom sheet, copy/clear day, tabs for several schedules,
  active schedule from a RoomMind selector entity, explicit save with conflict detection,
  English and German UI.
- Documentation: card visibility (user condition) as interim workaround for restricting who can edit.
