# Card browser test

`card.test.html` loads `schedule-editor-card.js` straight from the integration folder, mocks Home Assistant
(`hass.callWS` for `schedule_editor.get`/`set` and `roommind/settings/get`) and checks the week model and the card:
rendering, tabs and shift selector, block dialog, overlap check, copy day, save payload and revision conflict,
read-only tabs, drag to create/move, tap to open, phone layout, the RoomMind "no block" setting and the update notice.

## Run

```bash
tests/frontend/run.sh            # wide and phone layout, English and German; exit code 1 on failures
tests/frontend/run.sh shots      # additionally screenshots in tests/frontend/shots/ (git-ignored)
```

Needs Chrome, Chromium or Edge; set `CHROME=/path/to/browser` if it is not found. Works on Linux and in Git Bash on Windows.

You can also open `card.test.html` in a browser directly. Parameters: `width=<px>` (≤ 560 shows the phone layout),
`lang=en|de`, `dialog=1` (leaves a block dialog open). The results are listed below the card; the last line reads
`RESULT: <n> passed, <m> failed`.

The CI runs this test in the `card` job of `.github/workflows/validate.yml`.
