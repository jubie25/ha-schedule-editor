# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow
[Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-02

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
