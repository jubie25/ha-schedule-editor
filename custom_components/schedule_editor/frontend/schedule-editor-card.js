/**
 * Schedule Editor Card 0.4.0
 *
 * Lovelace card to edit Home Assistant schedule helpers (schedule.*) without
 * admin rights. Reads and writes through the schedule_editor integration
 * (actions schedule_editor.get / schedule_editor.set). No build step needed.
 */

const CARD_VERSION = "0.4.0";
const DAY_MINUTES = 1440;
const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const TEMP_KEYS = ["temperature", "heat_temperature", "cool_temperature"];
const NARROW_MAX = 560;
const DRAG_THRESHOLD = 5;
const AUTO_SAVE_DELAY = 800; // ms after the last change
const UNDO_LIMIT = 20;
const AXIS_WIDE = [0, 3, 6, 9, 12, 15, 18, 21, 24];
const AXIS_NARROW = [0, 6, 12, 18, 24];

// ─── Translations ──────────────────────────────────────────────────────────

const I18N = {
  en: {
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    days_short: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    title: "Heating schedule",
    today: "today",
    active: "active",
    active_now: "Active now: {name}",
    comfort: "Comfort",
    own_temp: "Own temperature",
    heating: "Heating",
    cooling: "Cooling",
    no_block: "No block",
    no_block_eco: "No block: eco",
    no_block_off: "No block: off",
    add_block: "Add block",
    copy_day: "Copy to other days",
    clear_day: "Clear day",
    day_actions: "Actions for {day}",
    new_block: "New block",
    edit_block: "Edit block",
    start: "Start",
    end: "End",
    until_midnight: "Until end of day (24:00)",
    temperature: "Temperature",
    comfort_hint: "Uses the room's comfort temperature.",
    extra_data: "Kept block data: {keys}",
    preheat: "Pre-heating before this block",
    preheat_room: "Room setting",
    preheat_on: "Always",
    preheat_limit: "Limited",
    preheat_off: "Never",
    preheat_minutes: "Start at most",
    preheat_hint_room:
      "Uses the room's RoomMind setting \"Pre-heat before schedule blocks\".",
    preheat_hint_room_on:
      "Uses the room's RoomMind setting, currently on: heating starts early enough for the room to be warm when the block begins.",
    preheat_hint_room_off:
      "Uses the room's RoomMind setting, currently off: heating starts only shortly before the block.",
    preheat_hint_room_mixed:
      "Uses the RoomMind setting of each room using this schedule; it differs between them.",
    preheat_hint_on:
      "Heating starts early enough for the room to be warm when the block begins, even if the room setting is off.",
    preheat_hint_limit:
      "Heating starts early, but at most {time} before the block begins.",
    preheat_hint_off: "Heating starts only shortly before the block begins.",
    delete: "Delete",
    cancel: "Cancel",
    apply: "Apply",
    save: "Save",
    discard: "Discard",
    reload: "Reload",
    unsaved: "Unsaved changes",
    saving: "Saving…",
    saved: "Saved",
    auto_saved: "Changes are saved automatically",
    undo: "Undo",
    loading: "Loading…",
    copy_title: "Copy {day} to",
    weekdays: "Mon–Fri",
    weekend: "Weekend",
    all_days: "All",
    hint_wide:
      "Drag on free space for a new block, drag a block to move it, drag its edges to change the time. A click opens it.",
    hint_narrow: "Tap a free spot for a new block, tap a block to edit it. Drag to move.",
    no_blocks: "No blocks on this day.",
    no_blocks_eco: "No blocks: eco all day.",
    no_blocks_off: "No blocks: off all day.",
    read_only_not_allowed: "View only: this schedule is not enabled for editing.",
    read_only_yaml: "View only: this schedule is defined in YAML.",
    err_order: "The end must be after the start.",
    err_overlap: "Overlaps with {range}.",
    err_no_entities: "Add at least one schedule entity to the card configuration.",
    err_not_installed: "The Schedule Editor integration is not set up.",
    err_generic: "Something went wrong: {message}",
    // Messages for errors raised by the integration (translation keys)
    update_available: "Version {version} is installed. Reload the page to use it.",
    reload_page: "Reload page",
    confirm_reload: "Unsaved changes will be lost. Reload anyway?",
    ex_not_configured: "The Schedule Editor integration is not set up.",
    ex_unknown_entity: "{entity_id} is not a schedule helper.",
    ex_entity_not_allowed: "{entity_id} may not be edited.",
    ex_not_editable: "This schedule cannot be edited.",
    ex_collection_unavailable: "The schedule storage could not be accessed.",
    ex_revision_mismatch: "The schedule has been changed elsewhere. Reload and try again.",
    ex_update_failed: "Saving failed. See the Home Assistant log.",
    ex_overlap: "{day}: blocks overlap.",
    ex_temperature_out_of_range: "{day}: temperature {value} is outside {min}–{max}.",
    ex_invalid_preheat: "{day}: invalid pre-heat value {value}.",
    ed_title: "Title",
    ed_entities: "Schedules (one tab each)",
    ed_selector: "Shift switch (input_boolean / input_number)",
    ed_language: "Language",
    ed_slot_minutes: "Grid step (minutes)",
    ed_cooling: "Show cooling temperature",
    ed_no_block: "Outside blocks",
    ed_auto_save: "Save changes automatically",
  },
  de: {
    days: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    days_short: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    title: "Heizplan",
    today: "heute",
    active: "aktiv",
    active_now: "Aktiv: {name}",
    comfort: "Komfort",
    own_temp: "Eigene Temperatur",
    heating: "Heizen",
    cooling: "Kühlen",
    no_block: "Kein Block",
    no_block_eco: "Kein Block: Eco",
    no_block_off: "Kein Block: Aus",
    add_block: "Block hinzufügen",
    copy_day: "Auf andere Tage kopieren",
    clear_day: "Tag leeren",
    day_actions: "Aktionen für {day}",
    new_block: "Neuer Block",
    edit_block: "Block bearbeiten",
    start: "Beginn",
    end: "Ende",
    until_midnight: "Bis Tagesende (24:00)",
    temperature: "Temperatur",
    comfort_hint: "Verwendet die Komfort-Temperatur des Raums.",
    extra_data: "Erhaltene Block-Daten: {keys}",
    preheat: "Vorheizen vor diesem Block",
    preheat_room: "Wie Raum",
    preheat_on: "Immer",
    preheat_limit: "Begrenzt",
    preheat_off: "Nie",
    preheat_minutes: "Höchstens vorher",
    preheat_hint_room:
      "Übernimmt die RoomMind-Einstellung „Vor Zeitplanblöcken vorheizen“ des Raums.",
    preheat_hint_room_on:
      "Übernimmt die RoomMind-Einstellung des Raums, zurzeit an: Die Heizung startet so früh, dass der Raum zu Blockbeginn warm ist.",
    preheat_hint_room_off:
      "Übernimmt die RoomMind-Einstellung des Raums, zurzeit aus: Die Heizung startet erst kurz vor dem Block.",
    preheat_hint_room_mixed:
      "Übernimmt die RoomMind-Einstellung jedes Raums mit diesem Zeitplan; sie ist dort unterschiedlich.",
    preheat_hint_on:
      "Die Heizung startet so früh, dass der Raum zu Blockbeginn warm ist, auch wenn die Raumeinstellung aus ist.",
    preheat_hint_limit:
      "Die Heizung startet früher, aber höchstens {time} vor Blockbeginn.",
    preheat_hint_off: "Die Heizung startet erst kurz vor Blockbeginn.",
    delete: "Löschen",
    cancel: "Abbrechen",
    apply: "Übernehmen",
    save: "Speichern",
    discard: "Verwerfen",
    reload: "Neu laden",
    unsaved: "Ungespeicherte Änderungen",
    saving: "Speichere…",
    saved: "Gespeichert",
    auto_saved: "Änderungen werden automatisch gespeichert",
    undo: "Rückgängig",
    loading: "Lade…",
    copy_title: "{day} kopieren nach",
    weekdays: "Mo–Fr",
    weekend: "Wochenende",
    all_days: "Alle",
    hint_wide:
      "Auf freier Fläche ziehen für einen neuen Block, einen Block ziehen zum Verschieben, seine Ränder ziehen für die Zeiten. Ein Klick öffnet ihn.",
    hint_narrow:
      "Freie Stelle antippen für einen neuen Block, Block antippen zum Bearbeiten. Ziehen verschiebt.",
    no_blocks: "Keine Blöcke an diesem Tag.",
    no_blocks_eco: "Keine Blöcke: ganztägig Eco.",
    no_blocks_off: "Keine Blöcke: ganztägig aus.",
    read_only_not_allowed: "Nur Ansicht: Dieser Zeitplan ist nicht zur Bearbeitung freigegeben.",
    read_only_yaml: "Nur Ansicht: Dieser Zeitplan ist in YAML definiert.",
    err_order: "Das Ende muss nach dem Beginn liegen.",
    err_overlap: "Überschneidet sich mit {range}.",
    err_no_entities: "Mindestens eine Zeitplan-Entität in der Kartenkonfiguration angeben.",
    err_not_installed: "Die Integration Schedule Editor ist nicht eingerichtet.",
    err_generic: "Fehler: {message}",
    update_available: "Version {version} ist installiert. Seite neu laden, um sie zu verwenden.",
    reload_page: "Neu laden",
    confirm_reload: "Ungespeicherte Änderungen gehen verloren. Trotzdem neu laden?",
    ex_not_configured: "Die Integration Schedule Editor ist nicht eingerichtet.",
    ex_unknown_entity: "{entity_id} ist kein Zeitplan-Helfer.",
    ex_entity_not_allowed: "{entity_id} darf nicht bearbeitet werden.",
    ex_not_editable: "Dieser Zeitplan kann nicht bearbeitet werden.",
    ex_collection_unavailable: "Auf den Zeitplan-Speicher konnte nicht zugegriffen werden.",
    ex_revision_mismatch:
      "Der Zeitplan wurde inzwischen an anderer Stelle geändert. Neu laden und erneut versuchen.",
    ex_update_failed: "Speichern fehlgeschlagen. Details im Home-Assistant-Log.",
    ex_overlap: "{day}: Blöcke überschneiden sich.",
    ex_temperature_out_of_range: "{day}: Temperatur {value} liegt außerhalb von {min}–{max}.",
    ex_invalid_preheat: "{day}: ungültiger Vorheizwert {value}.",
    ed_title: "Titel",
    ed_entities: "Zeitpläne (je ein Tab)",
    ed_selector: "Schicht-Schalter (input_boolean / input_number)",
    ed_language: "Sprache",
    ed_slot_minutes: "Rasterschritt (Minuten)",
    ed_cooling: "Kühl-Temperatur anzeigen",
    ed_no_block: "Außerhalb von Blöcken",
    ed_auto_save: "Änderungen automatisch speichern",
  },
};

function resolveLanguage(config, hass) {
  const wanted = (config && config.language) || "en";
  if (wanted === "auto") {
    const lang = ((hass && (hass.locale?.language || hass.language)) || "en").slice(0, 2);
    return I18N[lang] ? lang : "en";
  }
  return I18N[wanted] ? wanted : "en";
}

function translate(lang, key, vars) {
  let text = I18N[lang]?.[key] ?? I18N.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.split(`{${name}}`).join(String(value));
    }
  }
  return text;
}

// ─── Week model (minutes since midnight, end may be 1440) ─────────────────

function parseTime(value) {
  const parts = String(value).split(":");
  const h = Number(parts[0]) || 0;
  const m = Number(parts[1]) || 0;
  const s = Number(parts[2]) || 0;
  return Math.min(DAY_MINUTES, h * 60 + m + s / 60);
}

function storageTime(minutes) {
  const total = Math.round(minutes * 60);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function hm(minutes) {
  const total = Math.round(minutes);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function sortDay(day) {
  return [...day].sort((a, b) => a.start - b.start);
}

function parseWeek(source) {
  return WEEKDAYS.map((name) =>
    sortDay(
      (Array.isArray(source?.[name]) ? source[name] : []).map((r) => {
        const block = { start: parseTime(r.from), end: parseTime(r.to) };
        if (r.data && typeof r.data === "object" && Object.keys(r.data).length) {
          block.data = { ...r.data };
        }
        return block;
      }),
    ),
  );
}

function serializeDay(day) {
  return day.map((b) => {
    const range = { from: storageTime(b.start), to: storageTime(b.end) };
    if (b.data && Object.keys(b.data).length) range.data = { ...b.data };
    return range;
  });
}

function weekKey(week) {
  return JSON.stringify(week.map(serializeDay));
}

function cloneWeek(week) {
  return week.map((day) => day.map((b) => ({ ...b, data: b.data ? { ...b.data } : undefined })));
}

function replaceDay(week, dayIndex, day) {
  return week.map((d, i) => (i === dayIndex ? sortDay(day) : d));
}

function neighbourLimits(day, index) {
  return {
    min: index > 0 ? day[index - 1].end : 0,
    max: index < day.length - 1 ? day[index + 1].start : DAY_MINUTES,
  };
}

function gapAt(day, minute) {
  let min = 0;
  for (const b of day) {
    if (minute >= b.start && minute < b.end) return null;
    if (b.end <= minute) min = Math.max(min, b.end);
  }
  let max = DAY_MINUTES;
  for (const b of day) if (b.start > minute) max = Math.min(max, b.start);
  return { min, max };
}

function snap(minutes, step) {
  return Math.max(0, Math.min(DAY_MINUTES, Math.round(minutes / step) * step));
}

function moveBlock(week, dayIndex, index, start) {
  const day = week[dayIndex];
  const block = day[index];
  if (!block) return week;
  const length = block.end - block.start;
  const { min, max } = neighbourLimits(day, index);
  const clamped = Math.max(min, Math.min(start, max - length));
  if (clamped === block.start) return week;
  const next = [...day];
  next[index] = { ...block, start: clamped, end: clamped + length };
  return replaceDay(week, dayIndex, next);
}

function resizeBlock(week, dayIndex, index, edge, minute, minLength) {
  const day = week[dayIndex];
  const block = day[index];
  if (!block) return week;
  const { min, max } = neighbourLimits(day, index);
  const changed =
    edge === "start"
      ? { ...block, start: Math.max(min, Math.min(minute, block.end - minLength)) }
      : { ...block, end: Math.min(max, Math.max(minute, block.start + minLength)) };
  if (changed.start === block.start && changed.end === block.end) return week;
  const next = [...day];
  next[index] = changed;
  return replaceDay(week, dayIndex, next);
}

/** New block between a and b inside the free gap at a; null when there is no room. */
function createBlock(week, dayIndex, a, b, minLength) {
  const day = week[dayIndex];
  const gap = gapAt(day, Math.min(Math.max(a, 0), DAY_MINUTES - 1));
  if (!gap || gap.max - gap.min < minLength) return null;
  let start = Math.max(gap.min, Math.min(a, b));
  let end = Math.min(gap.max, Math.max(a, b));
  if (end - start < minLength) {
    if (start + minLength <= gap.max) end = start + minLength;
    else {
      end = gap.max;
      start = end - minLength;
    }
  }
  const block = { start, end };
  const next = sortDay([...day, block]);
  return { week: replaceDay(week, dayIndex, next), index: next.indexOf(block) };
}

function num(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return undefined;
}

function blockTemps(block) {
  const d = block.data || {};
  const single = num(d.temperature);
  return {
    heat: num(d.heat_temperature) ?? single,
    cool: num(d.cool_temperature) ?? single,
    single,
  };
}

function usesComfort(block) {
  const d = block.data || {};
  return TEMP_KEYS.every((k) => num(d[k]) === undefined);
}

/**
 * Block data with the chosen temperature. null = comfort (all temperature keys go).
 * Own temperatures are written as heat_temperature / cool_temperature like RoomMind does;
 * a plain `temperature` moves to the side that is not edited so that side keeps its value.
 */
function withTemps(data, temps, cooling) {
  const next = { ...(data || {}) };
  if (temps === null) {
    for (const k of TEMP_KEYS) delete next[k];
  } else {
    const single = num(next.temperature);
    delete next.temperature;
    next.heat_temperature = temps.heat;
    if (cooling) next.cool_temperature = temps.cool;
    else if (single !== undefined && num(next.cool_temperature) === undefined) {
      next.cool_temperature = single;
    }
  }
  return Object.keys(next).length ? next : undefined;
}

// Block data key RoomMind reads for pre-heating: true/false, or the longest lead in minutes.
// Absent: the room's switch "Pre-heat before schedule blocks" (preheat_enabled) applies.
const PREHEAT_KEY = "preheat";
const PREHEAT_MIN = 5;
const PREHEAT_MAX = 720;
const PREHEAT_DEFAULT = 60;
const PREHEAT_STEP = 15;
const PREHEAT_TRUE = ["true", "on", "yes"];
const PREHEAT_FALSE = ["false", "off", "no"];

/** "room" | "on" | "off" | minutes, parsed like RoomMind's parse_block_preheat. */
function blockPreheat(block) {
  const raw = block.data?.[PREHEAT_KEY];
  if (raw === undefined || raw === null) return "room";
  if (typeof raw === "boolean") return raw ? "on" : "off";
  if (typeof raw === "string") {
    const word = raw.trim().toLowerCase();
    if (PREHEAT_TRUE.includes(word)) return "on";
    if (PREHEAT_FALSE.includes(word)) return "off";
  }
  const minutes = num(raw);
  if (minutes === undefined) return "room";
  return minutes <= 0 ? "off" : minutes;
}

/** Block data with a pre-heat setting; "room" removes the key, other keys stay. */
function withPreheat(data, preheat) {
  const next = { ...(data || {}) };
  if (preheat === "room") delete next[PREHEAT_KEY];
  else if (preheat === "on") next[PREHEAT_KEY] = true;
  else if (preheat === "off") next[PREHEAT_KEY] = false;
  else next[PREHEAT_KEY] = Math.max(PREHEAT_MIN, Math.min(PREHEAT_MAX, Math.round(preheat)));
  return Object.keys(next).length ? next : undefined;
}

function fmtDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

function roundStep(value, step) {
  const decimals = (String(step).split(".")[1] || "").length;
  return Number((Math.round(value / step) * step).toFixed(decimals));
}

/** Index of the active schedule like RoomMind resolves its schedule selector. */
function activeIndex(hass, selector, count) {
  if (!selector || !hass || count === 0) return 0;
  const state = hass.states[selector];
  if (!state || state.state === "unavailable" || state.state === "unknown") return 0;
  if (selector.startsWith("input_boolean.")) return state.state === "on" ? 1 : 0;
  if (selector.startsWith("input_number.")) {
    const idx = Math.trunc(Number(state.state)) - 1;
    return Number.isFinite(idx) && idx >= 0 && idx < count ? idx : -1;
  }
  return 0;
}

/**
 * True when version a (from the integration) is newer than b (this card), e.g. "0.10.0" > "0.9.1".
 * Without a restart the integration may still report an older version; reloading would not help then.
 */
function newerVersion(a, b) {
  if (!a || !b) return false;
  const pa = String(a).split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0;
  }
  return false;
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeEntities(config) {
  const raw = config.entities ?? (config.entity ? [config.entity] : []);
  return (Array.isArray(raw) ? raw : [raw])
    .map((e) => (typeof e === "string" ? { entity: e } : e))
    .filter((e) => e && typeof e.entity === "string" && e.entity.startsWith("schedule."));
}

// ─── Styles ────────────────────────────────────────────────────────────────

const TOKENS = `
  --se-heat: var(--state-climate-heat-color, #ff8100);
  --se-radius: 12px;
  --se-radius-sm: 8px;
  --se-touch: 44px;
  --se-fill: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
  --se-fill-strong: color-mix(in srgb, var(--primary-text-color) 12%, transparent);
  --se-border: color-mix(in srgb, var(--primary-text-color) 12%, transparent);
  --se-surface: var(--ha-card-background, var(--card-background-color, #fff));
`;

const CARD_STYLES = `
  :host { display: block; ${TOKENS} }
  [hidden] { display: none !important; }
  ha-card { padding: 16px; display: flex; flex-direction: column; gap: 14px; overflow: hidden; }
  .head { display: flex; align-items: center; gap: 12px; min-height: 32px; }
  .head h2 { margin: 0; font-size: 1.25rem; font-weight: 500; flex: 1; min-width: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;
    background: color-mix(in srgb, var(--se-heat) 16%, transparent); color: var(--primary-text-color);
    font-size: 0.8rem; white-space: nowrap; }
  .chip::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--se-heat); }
  .tabs { display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: var(--se-fill);
    overflow-x: auto; scrollbar-width: none; }
  .tabs::-webkit-scrollbar { display: none; }
  .tab { flex: 1 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    min-height: 36px; padding: 0 14px; border: 0; border-radius: 999px; background: none;
    color: var(--secondary-text-color); font: inherit; font-size: 0.9rem; cursor: pointer; white-space: nowrap; }
  .tab[aria-selected="true"] { background: var(--se-surface); color: var(--primary-text-color); font-weight: 500;
    box-shadow: 0 1px 3px rgba(0,0,0,0.18); }
  .tab .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--se-heat); }
  .tab .dirty { width: 6px; height: 6px; border-radius: 50%; background: var(--primary-color); }
  .notice { display: flex; gap: 10px; align-items: center; padding: 10px 12px; border-radius: var(--se-radius-sm);
    background: var(--se-fill); color: var(--secondary-text-color); font-size: 0.875rem; }
  .notice.error { background: color-mix(in srgb, var(--error-color, #db4437) 14%, transparent);
    color: var(--primary-text-color); }
  .notice { flex-wrap: wrap; }
  .notice.update { background: color-mix(in srgb, var(--primary-color) 14%, transparent); color: var(--primary-text-color); }
  .notice ha-icon { --mdc-icon-size: 20px; flex: none; }
  .notice span { flex: 1; }
  .hint { margin: 0; color: var(--secondary-text-color); font-size: 0.8rem; }

  .grid { display: grid; grid-template-columns: 40px minmax(0, 1fr) 36px; gap: 6px 8px; align-items: center; }
  .grid.readonly { grid-template-columns: 40px minmax(0, 1fr); }
  .axis { position: relative; height: 16px; font-size: 0.72rem; color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums; }
  .axis span { position: absolute; top: 0; transform: translateX(-50%); }
  .axis span.first { transform: none; }
  .axis span.last { transform: translateX(-100%); }
  .day { display: flex; flex-direction: column; font-size: 0.9rem; line-height: 1.15; }
  .day.today { color: var(--primary-color); font-weight: 500; }
  .day small { font-size: 0.7rem; font-weight: 400; }

  .track { position: relative; height: 40px; border-radius: var(--se-radius-sm); background-color: var(--se-fill);
    background-image: repeating-linear-gradient(to right, transparent 0 calc(12.5% - 1px),
      var(--se-border) calc(12.5% - 1px) 12.5%);
    touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .track.tall { height: 64px; background-image: repeating-linear-gradient(to right, transparent 0 calc(25% - 1px),
      var(--se-border) calc(25% - 1px) 25%); }
  .track.editable { cursor: crosshair; }
  .block { position: absolute; top: 3px; bottom: 3px; box-sizing: border-box; display: flex; align-items: center;
    justify-content: center; min-width: 4px; padding: 0 4px; overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--se-heat) 60%, transparent); border-radius: 6px;
    background: color-mix(in srgb, var(--se-heat) var(--tint, 28%), var(--se-surface));
    color: var(--primary-text-color); font: inherit; font-size: 0.8rem; white-space: nowrap; cursor: default; }
  .editable .block { cursor: grab; }
  .block:focus-visible, .block.selected { outline: 2px solid var(--primary-color); outline-offset: 1px; z-index: 1; }
  .block .text { overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
  .edge { position: absolute; top: 0; bottom: 0; width: 10px; cursor: ew-resize; }
  .edge.start { left: 0; } .edge.end { right: 0; }
  .edge::after { content: ""; position: absolute; top: 30%; bottom: 30%; left: 4px; width: 2px; border-radius: 1px;
    background: var(--se-heat); opacity: 0; }
  .block:hover .edge::after, .block:focus-visible .edge::after { opacity: 0.9; }
  .now { position: absolute; top: -4px; bottom: -4px; width: 2px; margin-left: -1px;
    background: var(--primary-text-color); pointer-events: none; z-index: 2; border-radius: 1px; }
  .dragging, .dragging * { cursor: grabbing !important; }

  .icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px;
    padding: 0; border: 0; border-radius: 50%; background: none; color: var(--secondary-text-color); cursor: pointer; }
  .icon-btn:hover { background: var(--se-fill); }
  .icon-btn ha-icon { --mdc-icon-size: 20px; }

  .chips { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .daychip { display: flex; flex-direction: column; align-items: stretch; gap: 6px; min-height: var(--se-touch);
    padding: 6px 4px; border: 1px solid transparent; border-radius: var(--se-radius-sm); background: var(--se-fill);
    color: var(--primary-text-color); font: inherit; font-size: 0.85rem; cursor: pointer; }
  .daychip.today { color: var(--primary-color); font-weight: 500; }
  .daychip[aria-selected="true"] { border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 12%, transparent); }
  .mini { position: relative; height: 6px; border-radius: 3px; background: var(--se-fill-strong); overflow: hidden; }
  .mini i { position: absolute; top: 0; bottom: 0; background: var(--se-heat); }
  .dayhead { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .dayhead strong { font-size: 1rem; font-weight: 500; }
  .dayhead small { color: var(--secondary-text-color); }
  .list { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
  .item { display: flex; align-items: center; gap: 12px; width: 100%; min-height: var(--se-touch); padding: 6px 12px;
    box-sizing: border-box; border: 1px solid var(--se-border); border-radius: var(--se-radius-sm); background: none;
    color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer; }
  .item:hover { background: var(--se-fill); }
  .item .swatch { width: 12px; height: 28px; border-radius: 4px; flex: none;
    background: color-mix(in srgb, var(--se-heat) var(--tint, 28%), var(--se-surface));
    border: 1px solid color-mix(in srgb, var(--se-heat) 60%, transparent); }
  .item .time { flex: 1; font-variant-numeric: tabular-nums; }
  .item .temp { color: var(--secondary-text-color); }
  .item ha-icon { --mdc-icon-size: 18px; color: var(--secondary-text-color); }
  .empty { color: var(--secondary-text-color); font-size: 0.875rem; padding: 4px 0; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }

  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px; padding: 0 14px;
    border: 1px solid var(--se-border); border-radius: 999px; background: none; color: var(--primary-text-color);
    font: inherit; font-size: 0.875rem; cursor: pointer; }
  .btn:hover { background: var(--se-fill); }
  .btn ha-icon { --mdc-icon-size: 18px; }
  .btn.primary { border-color: var(--primary-color); background: var(--primary-color);
    color: var(--text-primary-color, #fff); }
  .btn.primary:hover { background: color-mix(in srgb, var(--primary-color) 88%, #000); }
  .btn:disabled { opacity: 0.5; cursor: default; }
  @media (pointer: coarse) { .btn { min-height: var(--se-touch); } .icon-btn { width: 40px; height: 40px; } }

  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.78rem; color: var(--secondary-text-color); }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .legend i { width: 16px; height: 10px; border-radius: 3px; border: 1px solid color-mix(in srgb, var(--se-heat) 60%, transparent);
    background: color-mix(in srgb, var(--se-heat) var(--tint, 28%), var(--se-surface)); }
  .legend i.none { border-color: var(--se-border); background: var(--se-fill); }

  .savebar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    margin: 0 -16px -16px; padding: 10px 16px; border-top: 1px solid var(--se-border); background: var(--se-surface); }
  .savebar span { flex: 1; min-width: 120px; font-size: 0.875rem; color: var(--secondary-text-color); }
  .savebar span.ok { color: var(--success-color, #43a047); }
  .savebar.narrow span { flex-basis: 100%; }
  .savebar.narrow .btn { flex: 1; }
  .sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); }
`;

const OVERLAY_STYLES = `
  :host { ${TOKENS} }
  [hidden] { display: none !important; }
  .scrim { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center;
    padding: 16px; background: rgba(0,0,0,0.45); animation: fade 0.15s ease-out; }
  .dialog { width: min(420px, 100%); max-height: calc(100vh - 32px); overflow: auto; box-sizing: border-box;
    padding: 20px; border-radius: 20px; background: var(--se-surface); color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, sans-serif));
    box-shadow: 0 8px 32px rgba(0,0,0,0.3); animation: pop 0.15s ease-out; }
  .dialog h3 { margin: 0 0 4px; font-size: 1.15rem; font-weight: 500; }
  .dialog .sub { margin: 0 0 16px; color: var(--secondary-text-color); font-size: 0.875rem; }
  .row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; margin-bottom: 8px; }
  label.field { display: flex; flex-direction: column; gap: 4px; font-size: 0.8rem; color: var(--secondary-text-color); }
  input[type="time"] { box-sizing: border-box; width: 100%; min-width: 0; min-height: var(--se-touch); padding: 0 12px;
    border: 1px solid var(--se-border); border-radius: var(--se-radius-sm); background: var(--se-fill);
    color: var(--primary-text-color); font: inherit; font-size: 1rem; color-scheme: light dark; }
  input[type="time"]:disabled { opacity: 0.5; }
  label.check { display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: 0.9rem; cursor: pointer; }
  label.check input { width: 18px; height: 18px; margin: 0; accent-color: var(--primary-color); }
  .section { margin-top: 12px; font-size: 0.8rem; color: var(--secondary-text-color); }
  .segmented { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px; padding: 4px; margin-top: 6px;
    border-radius: 999px; background: var(--se-fill); }
  .segmented button { min-height: 38px; border: 0; border-radius: 999px; background: none;
    color: var(--secondary-text-color); font: inherit; font-size: 0.9rem; cursor: pointer; }
  .segmented button[aria-pressed="true"] { background: var(--se-surface); color: var(--primary-text-color);
    font-weight: 500; box-shadow: 0 1px 3px rgba(0,0,0,0.18); }
  .stepper { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 10px; }
  .stepper .name { flex: 1; font-size: 0.9rem; }
  .stepper .value { min-width: 72px; text-align: center; font-size: 1.4rem; font-weight: 500;
    font-variant-numeric: tabular-nums; }
  .round { width: var(--se-touch); height: var(--se-touch); border: 1px solid var(--se-border); border-radius: 50%;
    background: none; color: var(--primary-text-color); font: inherit; font-size: 1.3rem; cursor: pointer; }
  .round:hover { background: var(--se-fill); }
  .note { margin: 10px 0 0; font-size: 0.8rem; color: var(--secondary-text-color); }
  .segmented.four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .segmented.four button { padding: 0 4px; font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stepper .value.wide { min-width: 96px; font-size: 1.15rem; }
  .error { margin: 12px 0 0; padding: 8px 12px; border-radius: var(--se-radius-sm); font-size: 0.85rem;
    background: color-mix(in srgb, var(--error-color, #db4437) 14%, transparent); }
  .buttons { display: flex; align-items: center; gap: 8px; margin-top: 20px; }
  .buttons .spacer { flex: 1; }
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 0 16px;
    border: 1px solid var(--se-border); border-radius: 999px; background: none; color: var(--primary-text-color);
    font: inherit; font-size: 0.9rem; cursor: pointer; }
  .btn:hover { background: var(--se-fill); }
  .btn.primary { border-color: var(--primary-color); background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .btn.danger { border-color: transparent; color: var(--error-color, #db4437); }
  .btn ha-icon { --mdc-icon-size: 18px; }
  .days { display: flex; flex-direction: column; }
  .days label.check { border-top: 1px solid var(--se-border); }
  .quick { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
  .menu { position: fixed; z-index: 9999; min-width: 220px; padding: 6px; border-radius: 12px;
    background: var(--se-surface); color: var(--primary-text-color); box-shadow: 0 6px 24px rgba(0,0,0,0.28);
    font-family: var(--ha-font-family-body, Roboto, sans-serif); animation: pop 0.12s ease-out; }
  .menu button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 40px; padding: 0 12px;
    border: 0; border-radius: 8px; background: none; color: inherit; font: inherit; font-size: 0.9rem;
    text-align: left; cursor: pointer; }
  .menu button:hover:not(:disabled) { background: var(--se-fill); }
  .menu button:disabled { opacity: 0.45; cursor: default; }
  .menu ha-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); }
  .catcher { position: fixed; inset: 0; z-index: 9998; }
  @media (max-width: 600px) {
    .scrim { align-items: flex-end; padding: 0; }
    .dialog { width: 100%; max-height: 90vh; border-radius: 20px 20px 0 0;
      padding-bottom: calc(20px + env(safe-area-inset-bottom)); animation: slide 0.2s ease-out; }
  }
  @keyframes fade { from { opacity: 0; } }
  @keyframes pop { from { opacity: 0; transform: scale(0.97); } }
  @keyframes slide { from { transform: translateY(100%); } }
`;

// ─── Card ──────────────────────────────────────────────────────────────────

class ScheduleEditorCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._entities = [];
    this._server = {}; // entity -> { name, allowed, editable, revision, week }
    this._drafts = {}; // entity -> week
    this._limits = { min_temp: 5, max_temp: 30, temp_step: 0.5, unit: "°C" };
    this._offAction = undefined; // RoomMind schedule_off_action: "eco" | "off" | null (unknown)
    this._tab = 0;
    this._tabChosen = false;
    this._day = (new Date().getDay() + 6) % 7;
    this._narrow = false;
    this._width = 0;
    this._loading = false;
    this._loaded = false;
    this._error = null;
    this._saving = false;
    this._savedAt = 0;
    this._autoTimer = null; // pending auto save
    this._history = []; // auto save: [{ entity, week }] before each change, newest last
    this._drag = null;
    this._preview = null;
    this._overlay = null;
    this._modal = null; // { type: "block" | "copy" | "menu", ... }
    this._selectorState = undefined;
    this._entityStamps = {};
    this._onRootPointerDown = this._onRootPointerDown.bind(this);
    this._onRootPointerMove = this._onRootPointerMove.bind(this);
    this._onRootPointerUp = this._onRootPointerUp.bind(this);
    this._onRootPointerCancel = this._onRootPointerCancel.bind(this);
    this._onRootClick = this._onRootClick.bind(this);
    this._onRootKey = this._onRootKey.bind(this);
    this._onDocKey = this._onDocKey.bind(this);
    this._onVisible = () => {
      if (!document.hidden) this._tickNow();
    };
    const root = this.shadowRoot;
    root.addEventListener("pointerdown", this._onRootPointerDown);
    root.addEventListener("pointermove", this._onRootPointerMove);
    root.addEventListener("pointerup", this._onRootPointerUp);
    root.addEventListener("pointercancel", this._onRootPointerCancel);
    root.addEventListener("click", this._onRootClick);
    root.addEventListener("keydown", this._onRootKey);
  }

  // ── Lovelace API ──

  static getConfigForm() {
    const label = (key) => translate("en", `ed_${key}`);
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "entities", required: true, selector: { entity: { domain: "schedule", multiple: true } } },
        { name: "selector", selector: { entity: { domain: ["input_boolean", "input_number"] } } },
        {
          type: "grid",
          name: "",
          schema: [
            {
              name: "language",
              selector: {
                select: {
                  mode: "dropdown",
                  options: [
                    { value: "en", label: "English" },
                    { value: "de", label: "Deutsch" },
                    { value: "auto", label: "Auto" },
                  ],
                },
              },
            },
            { name: "slot_minutes", selector: { number: { min: 5, max: 60, step: 5, mode: "box" } } },
          ],
        },
        {
          name: "no_block",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "auto", label: "Auto (RoomMind)" },
                { value: "eco", label: "Eco" },
                { value: "off", label: "Off / Aus" },
                { value: "none", label: "—" },
              ],
            },
          },
        },
        { name: "cooling", selector: { boolean: {} } },
        { name: "auto_save", selector: { boolean: {} } },
      ],
      computeLabel: (schema) => label(schema.name),
    };
  }

  static getStubConfig(hass) {
    const first = Object.keys(hass?.states || {}).find((id) => id.startsWith("schedule."));
    return { entities: first ? [first] : [] };
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    const slot = Number(config.slot_minutes ?? 15);
    if (!Number.isFinite(slot) || slot < 1 || slot > 60 || DAY_MINUTES % slot !== 0) {
      throw new Error("slot_minutes must divide 1440 and be between 1 and 60");
    }
    const entities = normalizeEntities(config);
    const changed = JSON.stringify(entities) !== JSON.stringify(this._entities);
    this._config = { ...config, slot_minutes: slot };
    this._entities = entities;
    if (changed) {
      this._server = {};
      this._drafts = {};
      this._loaded = false;
      this._tab = 0;
      this._tabChosen = false;
      if (this._hass) this._load();
    }
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    if (first) {
      this._load();
      this._render();
      return;
    }
    // Re-render only for changes this card shows.
    const selector = this._config.selector;
    const selState = selector ? hass.states[selector]?.state : undefined;
    let changed = selState !== this._selectorState;
    this._selectorState = selState;
    let reload = false;
    for (const { entity } of this._entities) {
      const stamp = hass.states[entity]?.last_updated;
      if (this._entityStamps[entity] !== stamp) {
        if (this._entityStamps[entity] !== undefined && !this._isDirty(entity)) reload = true;
        this._entityStamps[entity] = stamp;
      }
    }
    if (reload && !this._modal && !this._drag && !this._saving) this._load();
    else if (changed && !this._drag) this._render();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  connectedCallback() {
    this._resize ??= new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (!width) return;
      const narrow = width <= NARROW_MAX;
      const relayout = narrow !== this._narrow || Math.abs(width - this._width) > 40;
      this._width = width;
      this._narrow = narrow;
      if (relayout && !this._drag) requestAnimationFrame(() => this._render());
    });
    this._resize.observe(this);
    this._clock = setInterval(() => this._tickNow(), 60_000);
    document.addEventListener("keydown", this._onDocKey);
    document.addEventListener("visibilitychange", this._onVisible);
  }

  disconnectedCallback() {
    this._resize?.disconnect();
    clearInterval(this._clock);
    document.removeEventListener("keydown", this._onDocKey);
    document.removeEventListener("visibilitychange", this._onVisible);
    // Leaving the view must not lose a pending auto save.
    if (this._autoTimer) {
      clearTimeout(this._autoTimer);
      this._autoTimer = null;
      this._save();
    }
    this._closeModal();
    this._overlay?.remove();
    this._overlay = null;
  }

  // ── Helpers ──

  get _lang() {
    return resolveLanguage(this._config, this._hass);
  }

  _t(key, vars) {
    return translate(this._lang, key, vars);
  }

  get _auto() {
    return this._config.auto_save === true;
  }

  get _slot() {
    return this._config.slot_minutes;
  }

  get _current() {
    return this._entities[this._tab]?.entity;
  }

  _week(entity = this._current) {
    return this._drafts[entity] ?? this._server[entity]?.week ?? WEEKDAYS.map(() => []);
  }

  _canEdit(entity = this._current) {
    const s = this._server[entity];
    return !!(s && s.editable && s.allowed);
  }

  /** Translation key for "no block" texts: what happens outside blocks (eco, off or unknown). */
  _noBlockKey(base) {
    const mode = this._config.no_block || "auto";
    const action = mode === "auto" ? this._offAction : mode === "none" ? null : mode;
    return action === "eco" || action === "off" ? `${base}_${action}` : base;
  }

  /**
   * RoomMind's global schedule_off_action (readable without admin); null without RoomMind.
   * RoomMind sends no change events, so this is polled. Returns true when the value changed.
   */
  async _loadOffAction() {
    if (!this._hass || (this._config.no_block || "auto") !== "auto") return false;
    // Once RoomMind turned out to be missing, do not ask again on every tick.
    if (this._offAction === null) return false;
    let action;
    try {
      const result = await this._hass.callWS({ type: "roommind/settings/get" });
      action = result?.settings?.schedule_off_action === "off" ? "off" : "eco";
    } catch (_err) {
      action = null;
    }
    const changed = action !== this._offAction;
    this._offAction = action;
    return changed;
  }

  _isDirty(entity) {
    const draft = this._drafts[entity];
    const server = this._server[entity];
    return !!(draft && server && weekKey(draft) !== weekKey(server.week));
  }

  _anyDirty() {
    return this._entities.some(({ entity }) => this._isDirty(entity));
  }

  _tabName(i) {
    const e = this._entities[i];
    if (!e) return "";
    return (
      e.name ||
      this._hass?.states[e.entity]?.attributes?.friendly_name ||
      this._server[e.entity]?.name ||
      e.entity
    );
  }

  _fmtTemp(value) {
    const decimals = (String(this._limits.temp_step).split(".")[1] || "").length;
    return new Intl.NumberFormat(this._lang, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: Math.max(decimals, 1),
    }).format(value);
  }

  _look(block) {
    if (usesComfort(block)) {
      const label = this._t("comfort");
      return { label, short: label.slice(0, 1), tint: 26, description: label };
    }
    const t = blockTemps(block);
    const { min_temp: lo, max_temp: hi } = this._limits;
    const heat = t.heat ?? t.cool;
    let label;
    if (this._config.cooling && t.cool !== undefined && t.cool !== heat) {
      label = `${this._fmtTemp(heat)}–${this._fmtTemp(t.cool)}°`;
    } else label = `${this._fmtTemp(heat)}°`;
    const ratio = hi > lo && heat !== undefined ? (heat - lo) / (hi - lo) : 0.5;
    const tint = Math.round(32 + Math.max(0, Math.min(1, ratio)) * 48);
    return { label, short: label, tint, description: `${this._t("own_temp")} ${label}` };
  }

  _nowInfo() {
    const now = new Date();
    return { day: (now.getDay() + 6) % 7, minute: now.getHours() * 60 + now.getMinutes() };
  }

  // ── Data ──

  async _callService(service, data) {
    const result = await this._hass.callWS({
      type: "call_service",
      domain: "schedule_editor",
      service,
      service_data: data,
      return_response: true,
    });
    return result?.response;
  }

  _errorText(err) {
    if (err?.translation_key && I18N.en[`ex_${err.translation_key}`]) {
      return this._t(`ex_${err.translation_key}`, err.translation_placeholders || {});
    }
    if (err?.code === "service_not_found" || /not found/i.test(err?.message || "")) {
      return this._t("err_not_installed");
    }
    return this._t("err_generic", { message: err?.message || String(err) });
  }

  async _load() {
    if (!this._hass || !this._entities.length || this._loading) return;
    this._loading = true;
    this._render();
    try {
      const response = await this._callService("get", {
        entity_id: this._entities.map((e) => e.entity),
      });
      this._limits = { ...this._limits, ...(response?.limits || {}) };
      this._serverVersion = response?.version;
      await this._loadOffAction();
      const server = {};
      for (const [entity, s] of Object.entries(response?.schedules || {})) {
        server[entity] = {
          name: s.name,
          allowed: !!s.allowed,
          editable: !!s.editable,
          revision: s.revision,
          week: parseWeek(s),
        };
      }
      this._server = server;
      // Keep unsaved drafts, drop the ones that now match.
      for (const entity of Object.keys(this._drafts)) {
        if (!server[entity] || !this._isDirty(entity)) delete this._drafts[entity];
      }
      this._error = null;
      this._loaded = true;
      if (!this._tabChosen && this._config.selector) {
        const idx = activeIndex(this._hass, this._config.selector, this._entities.length);
        if (idx >= 0) this._tab = idx;
      }
    } catch (err) {
      this._error = this._errorText(err);
    } finally {
      this._loading = false;
      this._render();
    }
  }

  async _save() {
    if (this._saving) return;
    this._saving = true;
    this._error = null;
    this._render();
    try {
      for (const { entity } of this._entities) {
        if (!this._isDirty(entity) || !this._canEdit(entity)) continue;
        const week = this._drafts[entity];
        const data = { entity_id: entity, revision: this._server[entity].revision };
        WEEKDAYS.forEach((name, i) => (data[name] = serializeDay(week[i])));
        const response = await this._callService("set", data);
        this._server[entity] = {
          ...this._server[entity],
          revision: response?.revision ?? this._server[entity].revision,
          week: cloneWeek(week),
        };
        // A change made while saving stays as a draft (and is saved next).
        if (this._drafts[entity] === week) delete this._drafts[entity];
      }
      this._savedAt = Date.now();
      setTimeout(() => this._render(), 2600);
    } catch (err) {
      this._error = this._errorText(err);
    } finally {
      this._saving = false;
      if (this._auto && !this._error && this._anyDirty()) this._scheduleAutoSave();
      this._render();
    }
  }

  _scheduleAutoSave() {
    clearTimeout(this._autoTimer);
    this._autoTimer = setTimeout(() => {
      this._autoTimer = null;
      this._save();
    }, AUTO_SAVE_DELAY);
  }

  _discard() {
    clearTimeout(this._autoTimer);
    this._autoTimer = null;
    this._drafts = {};
    this._history = [];
    this._error = null;
    this._render();
  }

  _setWeek(week, entity = this._current) {
    if (this._auto) {
      this._history.push({ entity, week: this._week(entity) });
      if (this._history.length > UNDO_LIMIT) this._history.shift();
    }
    this._drafts[entity] = week;
    this._savedAt = 0;
    if (this._auto && !this._error) this._scheduleAutoSave();
    this._render();
  }

  /** Auto save: restore the week as it was before the last change, and save that. */
  _undo() {
    const last = this._history.pop();
    if (!last) return;
    const { entity, week } = last;
    const server = this._server[entity];
    if (server && weekKey(week) === weekKey(server.week)) delete this._drafts[entity];
    else this._drafts[entity] = week;
    const index = this._entities.findIndex((e) => e.entity === entity);
    if (index >= 0) this._tab = index;
    this._savedAt = 0;
    if (this._anyDirty()) this._scheduleAutoSave();
    this._render();
  }

  // ── Rendering ──

  _render() {
    if (!this._config) return;
    const root = this.shadowRoot;
    const focusKey = root.activeElement?.dataset?.focusKey;
    root.innerHTML = `<style>${CARD_STYLES}</style><ha-card>${this._cardHTML()}</ha-card>`;
    if (focusKey) root.querySelector(`[data-focus-key="${focusKey}"]`)?.focus();
  }

  _cardHTML() {
    const title = this._config.title ?? this._t("title");
    if (!this._entities.length) {
      return `${title ? `<div class="head"><h2>${esc(title)}</h2></div>` : ""}
        <div class="notice error"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <span>${esc(this._t("err_no_entities"))}</span></div>`;
    }
    const active = this._config.selector
      ? activeIndex(this._hass, this._config.selector, this._entities.length)
      : -1;
    const head =
      title || active >= 0
        ? `<div class="head"><h2>${esc(title)}</h2>${
            active >= 0 && this._entities.length > 1
              ? `<span class="chip">${esc(this._t("active_now", { name: this._tabName(active) }))}</span>`
              : ""
          }</div>`
        : "";
    const tabs =
      this._entities.length > 1
        ? `<div class="tabs" role="tablist">${this._entities
            .map(
              (e, i) => `<button class="tab" role="tab" data-action="tab" data-index="${i}"
                data-focus-key="tab-${i}" aria-selected="${i === this._tab}">
                ${i === active ? `<span class="dot" title="${esc(this._t("active"))}"></span>` : ""}
                ${esc(this._tabName(i))}${this._isDirty(e.entity) ? `<span class="dirty"></span>` : ""}</button>`,
            )
            .join("")}</div>`
        : "";
    const notices = [];
    if (newerVersion(this._serverVersion, CARD_VERSION)) {
      notices.push(`<div class="notice update"><ha-icon icon="mdi:update"></ha-icon>
        <span>${esc(this._t("update_available", { version: this._serverVersion }))}</span>
        <button class="btn primary" data-action="reload-page">${esc(this._t("reload_page"))}</button></div>`);
    }
    if (this._error) {
      notices.push(`<div class="notice error"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <span>${esc(this._error)}</span>
        <button class="btn" data-action="reload">${esc(this._t("reload"))}</button></div>`);
    }
    const s = this._server[this._current];
    if (s && !s.editable) {
      notices.push(`<div class="notice"><ha-icon icon="mdi:eye-outline"></ha-icon>
        <span>${esc(this._t("read_only_yaml"))}</span></div>`);
    } else if (s && !s.allowed) {
      notices.push(`<div class="notice"><ha-icon icon="mdi:eye-outline"></ha-icon>
        <span>${esc(this._t("read_only_not_allowed"))}</span></div>`);
    }
    let body;
    if (!this._loaded) {
      body = `<div class="empty">${esc(this._loading ? this._t("loading") : "")}</div>`;
    } else if (!s) {
      body = "";
    } else {
      body = this._narrow ? this._narrowHTML() : this._wideHTML();
    }
    return `${head}${tabs}${notices.join("")}${body}${this._loaded && s ? this._legendHTML() : ""}${this._saveBarHTML()}`;
  }

  _axisHTML(hours) {
    return `<div class="axis" aria-hidden="true">${hours
      .map(
        (h, i) =>
          `<span class="${i === 0 ? "first" : i === hours.length - 1 ? "last" : ""}"
            style="left:${(h / 24) * 100}%">${h}</span>`,
      )
      .join("")}</div>`;
  }

  _wideHTML() {
    const editable = this._canEdit();
    const week = this._preview ?? this._week();
    const now = this._nowInfo();
    const rows = week
      .map((blocks, day) => {
        const today = day === now.day;
        return `<div class="day ${today ? "today" : ""}">
            <span aria-hidden="true">${esc(this._t("days_short")[day])}</span>
            <span class="sr-only">${esc(this._t("days")[day])}</span>
            ${today ? `<small>${esc(this._t("today"))}</small>` : ""}</div>
          <div class="track ${editable ? "editable" : ""}" data-day="${day}" role="group"
            aria-label="${esc(this._t("days")[day])}">${this._blocksHTML(blocks, day, editable, today ? now.minute : -1)}</div>
          ${
            editable
              ? `<button class="icon-btn" data-action="day-menu" data-day="${day}" data-focus-key="menu-${day}"
                  aria-label="${esc(this._t("day_actions", { day: this._t("days")[day] }))}" aria-haspopup="menu">
                  <ha-icon icon="mdi:dots-vertical"></ha-icon></button>`
              : ""
          }`;
      })
      .join("");
    return `${editable ? `<p class="hint">${esc(this._t("hint_wide"))}</p>` : ""}
      <div class="grid ${editable ? "" : "readonly"} ${this._drag?.moved ? "dragging" : ""}">
        <span></span>${this._axisHTML(AXIS_WIDE)}${editable ? "<span></span>" : ""}${rows}</div>`;
  }

  _narrowHTML() {
    const editable = this._canEdit();
    const week = this._preview ?? this._week();
    const now = this._nowInfo();
    const day = this._day;
    const chips = week
      .map(
        (blocks, d) => `<button class="daychip ${d === now.day ? "today" : ""}" data-action="select-day"
          data-day="${d}" data-focus-key="chip-${d}" aria-selected="${d === day}" aria-label="${esc(this._t("days")[d])}">
          <span>${esc(this._t("days_short")[d])}</span>
          <span class="mini">${blocks
            .map(
              (b) =>
                `<i style="left:${(b.start / DAY_MINUTES) * 100}%;width:${((b.end - b.start) / DAY_MINUTES) * 100}%"></i>`,
            )
            .join("")}</span></button>`,
      )
      .join("");
    const blocks = week[day];
    const items = blocks.length
      ? `<ul class="list">${blocks
          .map((b, i) => {
            const look = this._look(b);
            return `<li><button class="item" data-action="open-block" data-day="${day}" data-index="${i}"
              data-focus-key="item-${day}-${i}" ${editable ? "" : "disabled"}>
              <span class="swatch" style="--tint:${look.tint}%"></span>
              <span class="time">${hm(b.start)} – ${hm(b.end)}</span>
              <span class="temp">${esc(look.label)}</span>
              ${editable ? `<ha-icon icon="mdi:chevron-right"></ha-icon>` : ""}</button></li>`;
          })
          .join("")}</ul>`
      : `<div class="empty">${esc(this._t(this._noBlockKey("no_blocks")))}</div>`;
    const actions = editable
      ? `<div class="actions">
          <button class="btn" data-action="add-block" data-day="${day}"><ha-icon icon="mdi:plus"></ha-icon>${esc(this._t("add_block"))}</button>
          <button class="btn" data-action="copy-day" data-day="${day}" ${blocks.length ? "" : "disabled"}>
            <ha-icon icon="mdi:content-copy"></ha-icon>${esc(this._t("copy_day"))}</button>
          <button class="btn" data-action="clear-day" data-day="${day}" ${blocks.length ? "" : "disabled"}>
            <ha-icon icon="mdi:eraser"></ha-icon>${esc(this._t("clear_day"))}</button></div>`
      : "";
    return `<div class="chips" role="tablist">${chips}</div>
      <div class="dayhead"><strong>${esc(this._t("days")[day])}</strong>
        ${day === now.day ? `<small>${esc(this._t("today"))}</small>` : ""}</div>
      ${this._axisHTML(AXIS_NARROW)}
      <div class="track tall ${editable ? "editable" : ""} ${this._drag?.moved ? "dragging" : ""}" data-day="${day}"
        role="group" aria-label="${esc(this._t("days")[day])}">${this._blocksHTML(blocks, day, editable, day === now.day ? now.minute : -1)}</div>
      ${editable ? `<p class="hint">${esc(this._t("hint_narrow"))}</p>` : ""}
      ${items}${actions}`;
  }

  _trackPx() {
    if (!this._width) return 400;
    return this._narrow ? this._width - 32 : this._width - 32 - 40 - 36 - 16;
  }

  _blocksHTML(blocks, day, editable, nowMinute) {
    const pxPerMin = this._trackPx() / DAY_MINUTES;
    const html = blocks.map((b, index) => {
      const look = this._look(b);
      const px = (b.end - b.start) * pxPerMin;
      const text = px >= 64 ? look.label : px >= 34 ? look.short : "";
      const style = `left:${(b.start / DAY_MINUTES) * 100}%;width:${((b.end - b.start) / DAY_MINUTES) * 100}%;--tint:${look.tint}%`;
      const aria = `${this._t("days")[day]} ${hm(b.start)}–${hm(b.end)}, ${look.description}`;
      if (!editable) {
        return `<div class="block" style="${style}" role="img" aria-label="${esc(aria)}">
          <span class="text">${esc(text)}</span></div>`;
      }
      return `<button type="button" class="block" style="${style}" data-day="${day}" data-index="${index}"
        data-focus-key="block-${day}-${index}" aria-label="${esc(aria)}" aria-haspopup="dialog">
        <span class="edge start" data-edge="start" aria-hidden="true"></span>
        <span class="text">${esc(text)}</span>
        <span class="edge end" data-edge="end" aria-hidden="true"></span></button>`;
    });
    if (nowMinute >= 0) {
      html.push(`<span class="now" style="left:${(nowMinute / DAY_MINUTES) * 100}%"></span>`);
    }
    return html.join("");
  }

  _legendHTML() {
    return `<div class="legend">
      <span><i style="--tint:26%"></i>${esc(this._t("comfort"))}</span>
      <span><i style="--tint:64%"></i>${esc(this._t("own_temp"))}</span>
      <span><i class="none"></i>${esc(this._t(this._noBlockKey("no_block")))}</span></div>`;
  }

  _saveBarHTML() {
    if (this._auto) return this._autoBarHTML();
    if (this._saving) {
      return `<div class="savebar"><span>${esc(this._t("saving"))}</span></div>`;
    }
    return this._manualBarHTML();
  }

  _manualBarHTML() {
    if (this._anyDirty()) {
      return `<div class="savebar ${this._narrow ? "narrow" : ""}"><span>${esc(this._t("unsaved"))}</span>
        <button class="btn" data-action="discard">${esc(this._t("discard"))}</button>
        <button class="btn primary" data-action="save"><ha-icon icon="mdi:content-save-outline"></ha-icon>${esc(this._t("save"))}</button></div>`;
    }
    if (this._savedAt && Date.now() - this._savedAt < 2500) {
      return `<div class="savebar"><span class="ok">✓ ${esc(this._t("saved"))}</span></div>`;
    }
    return "";
  }

  /** Auto save: status and undo; after a failed save the manual buttons come back. */
  _autoBarHTML() {
    if (this._error && this._anyDirty() && !this._saving) return this._manualBarHTML();
    if (!this._canEdit() && !this._history.length) return "";
    let status;
    if (this._saving || this._autoTimer) status = `<span>${esc(this._t("saving"))}</span>`;
    else if (this._savedAt && Date.now() - this._savedAt < 2500) {
      status = `<span class="ok">✓ ${esc(this._t("saved"))}</span>`;
    } else status = `<span>${esc(this._t("auto_saved"))}</span>`;
    const undo = this._history.length
      ? `<button class="btn" data-action="undo" data-focus-key="undo"><ha-icon icon="mdi:undo"></ha-icon>${esc(this._t("undo"))}</button>`
      : "";
    return `<div class="savebar auto">${status}${undo}</div>`;
  }

  _renderTrack(day) {
    const track = this.shadowRoot.querySelector(`.track[data-day="${day}"]`);
    if (!track) return;
    const week = this._preview ?? this._week();
    const now = this._nowInfo();
    track.innerHTML = this._blocksHTML(week[day], day, true, day === now.day ? now.minute : -1);
  }

  async _tickNow() {
    if (document.hidden) return;
    if (this._loaded) await this._loadOffAction();
    if (this._drag || this._modal) return;
    this._render();
  }

  // ── Pointer interaction ──

  _minuteAt(track, clientX) {
    const rect = track.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    return Math.max(0, Math.min(DAY_MINUTES, ratio * DAY_MINUTES));
  }

  _onRootPointerDown(e) {
    const path = e.composedPath();
    const target = path[0];
    const track = target.closest?.(".track.editable");
    if (!track || e.button !== 0 || this._drag || !this._canEdit()) return;
    const day = Number(track.dataset.day);
    const blockEl = target.closest(".block");
    let mode = "create";
    let index = -1;
    let blockStart = 0;
    if (blockEl) {
      index = Number(blockEl.dataset.index);
      blockStart = this._week()[day][index]?.start ?? 0;
      mode = target.dataset?.edge || "move";
    }
    this._drag = {
      mode,
      day,
      index,
      pointerId: e.pointerId,
      originX: e.clientX,
      originMinute: this._minuteAt(track, e.clientX),
      blockStart,
      track,
      moved: false,
    };
  }

  _onRootPointerMove(e) {
    const drag = this._drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!drag.moved && Math.abs(e.clientX - drag.originX) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      try {
        drag.track.setPointerCapture(e.pointerId);
      } catch (_err) {
        // Pointer already gone (or synthetic): the drag still works without capture.
      }
      drag.moved = true;
      drag.track.classList.add("dragging");
    }
    const minute = this._minuteAt(drag.track, e.clientX);
    const week = this._week();
    const slot = this._slot;
    let next;
    if (drag.mode === "move") {
      next = moveBlock(week, drag.day, drag.index, snap(drag.blockStart + minute - drag.originMinute, slot));
    } else if (drag.mode === "start" || drag.mode === "end") {
      next = resizeBlock(week, drag.day, drag.index, drag.mode, snap(minute, slot), slot);
    } else {
      const anchor = Math.floor(drag.originMinute / slot) * slot;
      next = createBlock(week, drag.day, anchor, snap(minute, slot), slot)?.week ?? week;
    }
    this._preview = next;
    this._renderTrack(drag.day);
  }

  _onRootPointerUp(e) {
    const drag = this._drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    this._drag = null;
    const preview = this._preview;
    this._preview = null;
    if (!drag.moved) {
      // A tap: open the block, or offer a new block at the tapped time.
      if (drag.index >= 0) this._openBlock(drag.day, drag.index);
      else this._newBlockAt(drag.day, drag.originMinute);
      return;
    }
    if (preview && weekKey(preview) !== weekKey(this._week())) this._setWeek(preview);
    else this._render();
  }

  _onRootPointerCancel() {
    if (!this._drag) return;
    this._drag = null;
    this._preview = null;
    this._render();
  }

  _onRootClick(e) {
    const target = e.composedPath()[0];
    const blockEl = target.closest?.(".block");
    // Pointer taps on blocks are handled on pointerup; keyboard activation arrives as click with detail 0.
    if (blockEl && e.detail === 0 && blockEl.dataset.index !== undefined) {
      this._openBlock(Number(blockEl.dataset.day), Number(blockEl.dataset.index));
      return;
    }
    const button = target.closest?.("[data-action]");
    if (!button || button.disabled) return;
    const day = Number(button.dataset.day);
    switch (button.dataset.action) {
      case "tab":
        this._tab = Number(button.dataset.index);
        this._tabChosen = true;
        this._render();
        break;
      case "select-day":
        this._day = day;
        this._render();
        break;
      case "open-block":
        this._openBlock(day, Number(button.dataset.index));
        break;
      case "add-block":
        this._addBlock(day);
        break;
      case "copy-day":
        this._openCopy(day);
        break;
      case "clear-day":
        this._setWeek(replaceDay(this._week(), day, []));
        break;
      case "day-menu":
        this._openMenu(day, button);
        break;
      case "save":
        this._save();
        break;
      case "discard":
        this._discard();
        break;
      case "undo":
        this._undo();
        break;
      case "reload-page":
        if (!this._anyDirty() || window.confirm(this._t("confirm_reload"))) location.reload();
        break;
      case "reload":
        this._error = null;
        this._drafts = {};
        this._history = [];
        this._load();
        break;
    }
  }

  _onRootKey(e) {
    const blockEl = e.composedPath()[0].closest?.(".block[data-index]");
    if (!blockEl || !this._canEdit()) return;
    const day = Number(blockEl.dataset.day);
    const index = Number(blockEl.dataset.index);
    const week = this._week();
    const block = week[day][index];
    if (!block) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      this._setWeek(replaceDay(week, day, week[day].filter((_, i) => i !== index)));
      return;
    }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const delta = e.key === "ArrowRight" ? this._slot : -this._slot;
    const next = e.shiftKey
      ? resizeBlock(week, day, index, "end", block.end + delta, this._slot)
      : moveBlock(week, day, index, block.start + delta);
    if (next !== week) this._setWeek(next);
  }

  _onDocKey(e) {
    if (e.key === "Escape" && this._modal) this._closeModal();
  }

  // ── Block operations ──

  _newBlockAt(day, minute) {
    const slot = this._slot;
    const start = Math.floor(minute / slot) * slot;
    const created = createBlock(this._week(), day, start, start + Math.max(60, slot), slot);
    if (!created) return;
    const block = created.week[day][created.index];
    this._openBlockDialog(day, -1, { start: block.start, end: block.end });
  }

  _addBlock(day) {
    // Suggest the largest free gap, at most two hours long.
    const blocks = this._week()[day];
    let best = null;
    let cursor = 0;
    for (const b of [...blocks, { start: DAY_MINUTES, end: DAY_MINUTES }]) {
      if (b.start - cursor >= this._slot && (!best || b.start - cursor > best.end - best.start)) {
        best = { start: cursor, end: b.start };
      }
      cursor = Math.max(cursor, b.end);
    }
    if (!best) return;
    const length = Math.min(120, best.end - best.start);
    this._openBlockDialog(day, -1, { start: best.start, end: best.start + length });
  }

  _openBlock(day, index) {
    const block = this._week()[day][index];
    if (block) this._openBlockDialog(day, index, block);
  }

  // ── Overlay (dialogs and menu live in document.body, outside ha-card's clipping) ──

  _ensureOverlay() {
    if (!this._overlay) {
      this._overlay = document.createElement("div");
      this._overlay.attachShadow({ mode: "open" });
      document.body.appendChild(this._overlay);
    }
    return this._overlay.shadowRoot;
  }

  _showModal(html, modal) {
    const root = this._ensureOverlay();
    this._modal = modal;
    this._modal.restoreFocus = this.shadowRoot.activeElement?.dataset?.focusKey;
    root.innerHTML = `<style>${OVERLAY_STYLES}</style>${html}`;
    const focus = root.querySelector("[autofocus]") || root.querySelector("button, input");
    focus?.focus();
  }

  _closeModal() {
    const restore = this._modal?.restoreFocus;
    this._modal = null;
    if (this._overlay) this._overlay.shadowRoot.innerHTML = "";
    if (restore) this.shadowRoot.querySelector(`[data-focus-key="${restore}"]`)?.focus();
  }

  _openMenu(day, anchor) {
    const rect = anchor.getBoundingClientRect();
    const empty = this._week()[day].length === 0;
    const top = Math.min(rect.bottom + 4, window.innerHeight - 160);
    const right = Math.max(8, window.innerWidth - rect.right);
    this._showModal(
      `<div class="catcher" data-action="close"></div>
      <div class="menu" role="menu" style="top:${top}px;right:${right}px">
        <button role="menuitem" data-action="add"><ha-icon icon="mdi:plus"></ha-icon>${esc(this._t("add_block"))}</button>
        <button role="menuitem" data-action="copy" ${empty ? "disabled" : ""}><ha-icon icon="mdi:content-copy"></ha-icon>${esc(this._t("copy_day"))}</button>
        <button role="menuitem" data-action="clear" ${empty ? "disabled" : ""}><ha-icon icon="mdi:eraser"></ha-icon>${esc(this._t("clear_day"))}</button>
      </div>`,
      { type: "menu", day },
    );
    const root = this._overlay.shadowRoot;
    root.querySelector(".catcher").addEventListener("click", () => this._closeModal());
    root.querySelector(".menu").addEventListener("click", (e) => {
      const action = e.target.closest("button")?.dataset.action;
      if (!action) return;
      this._closeModal();
      if (action === "add") this._addBlock(day);
      else if (action === "copy") this._openCopy(day);
      else if (action === "clear") this._setWeek(replaceDay(this._week(), day, []));
    });
  }

  _openBlockDialog(day, index, block) {
    const { min_temp: lo, max_temp: hi, temp_step: step } = this._limits;
    const cooling = !!this._config.cooling;
    const comfort = usesComfort(block);
    const t = blockTemps(block);
    const fallback = roundStep(Math.min(hi, Math.max(lo, 21)), step);
    const preheat = blockPreheat(block);
    const state = {
      comfort,
      heat: roundStep(Math.min(hi, Math.max(lo, t.heat ?? fallback)), step),
      cool: roundStep(Math.min(hi, Math.max(lo, t.cool ?? Math.min(hi, fallback + 3))), step),
      // Pre-heating is a RoomMind feature: offered when RoomMind is there or the block already sets it.
      showPreheat:
        this._config.preheat !== false &&
        (this._offAction !== null || block.data?.[PREHEAT_KEY] !== undefined),
      preheat: typeof preheat === "number" ? "limit" : preheat,
      minutes: typeof preheat === "number" ? preheat : PREHEAT_DEFAULT,
      roomPreheat: undefined, // "on" | "off" | "mixed" | null once RoomMind answered
    };
    const hidden = [...TEMP_KEYS, ...(state.showPreheat ? [PREHEAT_KEY] : [])];
    const extra = Object.keys(block.data || {}).filter((k) => !hidden.includes(k));
    const untilMidnight = block.end >= DAY_MINUTES;
    const unit = this._limits.unit || "°C";
    const stepper = (side, label) => `<div class="stepper">
        <span class="name">${esc(label)}</span>
        <button class="round" data-step="${side}" data-dir="-1" aria-label="−">−</button>
        <span class="value" data-value="${side}">${esc(this._fmtTemp(state[side]))}<small> ${esc(unit)}</small></span>
        <button class="round" data-step="${side}" data-dir="1" aria-label="+">+</button></div>`;
    const html = `<div class="scrim" data-action="scrim">
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="se-title">
        <h3 id="se-title">${esc(this._t(index < 0 ? "new_block" : "edit_block"))}</h3>
        <p class="sub">${esc(this._t("days")[day])} · ${esc(this._tabName(this._tab))}</p>
        <div class="row">
          <label class="field">${esc(this._t("start"))}
            <input type="time" step="60" name="start" value="${hm(block.start)}" autofocus></label>
          <label class="field">${esc(this._t("end"))}
            <input type="time" step="60" name="end" value="${untilMidnight ? "23:59" : hm(block.end)}"
              ${untilMidnight ? "disabled" : ""}></label>
        </div>
        <label class="check"><input type="checkbox" name="midnight" ${untilMidnight ? "checked" : ""}>
          ${esc(this._t("until_midnight"))}</label>
        <div class="section">${esc(this._t("temperature"))}</div>
        <div class="segmented temp-mode" role="group">
          <button data-mode="comfort" aria-pressed="${comfort}">${esc(this._t("comfort"))}</button>
          <button data-mode="own" aria-pressed="${!comfort}">${esc(this._t("own_temp"))}</button>
        </div>
        <div class="own" ${comfort ? "hidden" : ""}>
          ${stepper("heat", this._t("heating"))}${cooling ? stepper("cool", this._t("cooling")) : ""}
        </div>
        <p class="note comfort-note" ${comfort ? "" : "hidden"}>${esc(this._t("comfort_hint"))}</p>
        ${
          state.showPreheat
            ? `<div class="section">${esc(this._t("preheat"))}</div>
          <div class="segmented four preheat-mode" role="group">
            ${["room", "on", "limit", "off"]
              .map(
                (mode) => `<button data-preheat="${mode}" aria-pressed="${state.preheat === mode}"
                  title="${esc(this._t(`preheat_${mode}`))}">${esc(this._t(`preheat_${mode}`))}</button>`,
              )
              .join("")}
          </div>
          <div class="stepper preheat-minutes" ${state.preheat === "limit" ? "" : "hidden"}>
            <span class="name">${esc(this._t("preheat_minutes"))}</span>
            <button class="round" data-minutes="-1" aria-label="−">−</button>
            <span class="value wide" data-value="minutes">${esc(fmtDuration(state.minutes))}</span>
            <button class="round" data-minutes="1" aria-label="+">+</button>
          </div>
          <p class="note preheat-note"></p>`
            : ""
        }
        ${extra.length ? `<p class="note">${esc(this._t("extra_data", { keys: extra.join(", ") }))}</p>` : ""}
        <div class="error" hidden></div>
        <div class="buttons">
          ${index >= 0 ? `<button class="btn danger" data-action="delete"><ha-icon icon="mdi:delete-outline"></ha-icon>${esc(this._t("delete"))}</button>` : ""}
          <span class="spacer"></span>
          <button class="btn" data-action="cancel">${esc(this._t("cancel"))}</button>
          <button class="btn primary" data-action="apply">${esc(this._t("apply"))}</button>
        </div>
      </div></div>`;
    this._showModal(html, { type: "block", day, index });
    const root = this._overlay.shadowRoot;
    const q = (sel) => root.querySelector(sel);
    const endInput = q('input[name="end"]');
    q('input[name="midnight"]').addEventListener("change", (e) => {
      endInput.disabled = e.target.checked;
    });
    if (state.showPreheat) {
      const modal = this._modal;
      const updateNote = () => {
        q(".preheat-minutes").hidden = state.preheat !== "limit";
        q(".preheat-note").textContent = this._preheatHint(state);
      };
      root.querySelectorAll(".preheat-mode button").forEach((btn) =>
        btn.addEventListener("click", () => {
          state.preheat = btn.dataset.preheat;
          root.querySelectorAll(".preheat-mode button").forEach((b) =>
            b.setAttribute("aria-pressed", String(b.dataset.preheat === state.preheat)),
          );
          updateNote();
        }),
      );
      root.querySelectorAll("[data-minutes]").forEach((btn) =>
        btn.addEventListener("click", () => {
          const value = roundStep(state.minutes + Number(btn.dataset.minutes) * PREHEAT_STEP, PREHEAT_STEP);
          state.minutes = Math.max(PREHEAT_MIN, Math.min(PREHEAT_MAX, value));
          q('[data-value="minutes"]').textContent = fmtDuration(state.minutes);
          updateNote();
        }),
      );
      updateNote();
      // What "like the room" means right now: the room's pre-heat switch in RoomMind.
      this._roomPreheat(this._current).then((value) => {
        if (this._modal !== modal) return;
        state.roomPreheat = value;
        updateNote();
      });
    }
    root.querySelectorAll(".temp-mode button").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.comfort = btn.dataset.mode === "comfort";
        root.querySelectorAll(".temp-mode button").forEach((b) =>
          b.setAttribute("aria-pressed", String((b.dataset.mode === "comfort") === state.comfort)),
        );
        q(".own").hidden = state.comfort;
        q(".comfort-note").hidden = !state.comfort;
      }),
    );
    root.querySelectorAll("[data-step]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const side = btn.dataset.step;
        const value = roundStep(state[side] + Number(btn.dataset.dir) * step, step);
        state[side] = Math.min(hi, Math.max(lo, value));
        q(`[data-value="${side}"]`).innerHTML =
          `${esc(this._fmtTemp(state[side]))}<small> ${esc(unit)}</small>`;
      }),
    );
    q(".scrim").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) this._closeModal();
    });
    q(".buttons").addEventListener("click", (e) => {
      const action = e.target.closest("button")?.dataset.action;
      if (action === "cancel") this._closeModal();
      else if (action === "delete") {
        const week = this._week();
        this._closeModal();
        this._setWeek(replaceDay(week, day, week[day].filter((_, i) => i !== index)));
      } else if (action === "apply") {
        const error = this._applyBlock(day, index, block, state, {
          start: q('input[name="start"]').value,
          end: q('input[name="end"]').value,
          midnight: q('input[name="midnight"]').checked,
        });
        if (error) {
          const box = q(".error");
          box.textContent = error;
          box.hidden = false;
        }
      }
    });
  }

  _preheatHint(state) {
    if (state.preheat === "on") return this._t("preheat_hint_on");
    if (state.preheat === "off") return this._t("preheat_hint_off");
    if (state.preheat === "limit") {
      return this._t("preheat_hint_limit", { time: fmtDuration(state.minutes) });
    }
    const room = state.roomPreheat;
    return this._t(room ? `preheat_hint_room_${room}` : "preheat_hint_room");
  }

  /**
   * The pre-heat switch of the RoomMind room(s) using this schedule: "on", "off",
   * "mixed" (several rooms differ) or null (unknown). roommind/rooms/list needs no admin.
   */
  async _roomPreheat(entity) {
    try {
      const result = await this._hass.callWS({ type: "roommind/rooms/list" });
      const rooms = Object.values(result?.rooms || {}).filter((room) =>
        (room.schedules || []).some((s) => s && s.entity_id === entity),
      );
      if (!rooms.length) return null;
      const values = new Set(rooms.map((room) => room.preheat_enabled !== false));
      if (values.size > 1) return "mixed";
      return values.has(true) ? "on" : "off";
    } catch (_err) {
      return null;
    }
  }

  /** Returns an error text, or applies the block and closes the dialog. */
  _applyBlock(day, index, original, state, form) {
    if (!form.start || (!form.midnight && !form.end)) return this._t("err_order");
    const start = parseTime(form.start);
    const end = form.midnight ? DAY_MINUTES : parseTime(form.end);
    if (end <= start) return this._t("err_order");
    const week = this._week();
    const others = week[day].filter((_, i) => i !== index);
    const clash = others.find((b) => start < b.end && end > b.start);
    if (clash) return this._t("err_overlap", { range: `${hm(clash.start)}–${hm(clash.end)}` });
    const cooling = !!this._config.cooling;
    let data = withTemps(
      original.data,
      state.comfort ? null : { heat: state.heat, cool: state.cool },
      cooling,
    );
    if (state.showPreheat) {
      data = withPreheat(data, state.preheat === "limit" ? state.minutes : state.preheat);
    }
    const block = { start, end };
    if (data) block.data = data;
    this._closeModal();
    this._setWeek(replaceDay(week, day, [...others, block]));
    return null;
  }

  _openCopy(day) {
    const days = this._t("days");
    const html = `<div class="scrim">
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="se-copy">
        <h3 id="se-copy">${esc(this._t("copy_title", { day: days[day] }))}</h3>
        <p class="sub">${esc(this._tabName(this._tab))}</p>
        <div class="quick">
          <button class="btn" data-quick="0,1,2,3,4">${esc(this._t("weekdays"))}</button>
          <button class="btn" data-quick="5,6">${esc(this._t("weekend"))}</button>
          <button class="btn" data-quick="0,1,2,3,4,5,6">${esc(this._t("all_days"))}</button>
        </div>
        <div class="days">${days
          .map((name, d) =>
            d === day
              ? ""
              : `<label class="check"><input type="checkbox" value="${d}">${esc(name)}</label>`,
          )
          .join("")}</div>
        <div class="buttons"><span class="spacer"></span>
          <button class="btn" data-action="cancel">${esc(this._t("cancel"))}</button>
          <button class="btn primary" data-action="apply">${esc(this._t("apply"))}</button></div>
      </div></div>`;
    this._showModal(html, { type: "copy", day });
    const root = this._overlay.shadowRoot;
    const boxes = [...root.querySelectorAll('.days input[type="checkbox"]')];
    root.querySelector(".quick").addEventListener("click", (e) => {
      const quick = e.target.closest("button")?.dataset.quick;
      if (!quick) return;
      const wanted = quick.split(",").map(Number);
      const allOn = boxes.filter((b) => wanted.includes(Number(b.value))).every((b) => b.checked);
      boxes.forEach((b) => {
        if (wanted.includes(Number(b.value))) b.checked = !allOn;
      });
    });
    root.querySelector(".scrim").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) this._closeModal();
    });
    root.querySelector(".buttons").addEventListener("click", (e) => {
      const action = e.target.closest("button")?.dataset.action;
      if (action === "cancel") this._closeModal();
      else if (action === "apply") {
        const targets = boxes.filter((b) => b.checked).map((b) => Number(b.value));
        this._closeModal();
        if (!targets.length) return;
        const week = this._week();
        const source = week[day];
        let next = week;
        for (const d of targets) {
          next = replaceDay(
            next,
            d,
            source.map((b) => ({ ...b, data: b.data ? { ...b.data } : undefined })),
          );
        }
        this._setWeek(next);
      }
    });
  }
}

if (!customElements.get("schedule-editor-card")) {
  customElements.define("schedule-editor-card", ScheduleEditorCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "schedule-editor-card",
    name: "Schedule Editor Card",
    description: "Edit schedule helpers (e.g. RoomMind heating schedules) without admin rights.",
    preview: false,
    documentationURL: "https://github.com/jubie25/ha-schedule-editor",
  });
  console.info(`%c SCHEDULE-EDITOR-CARD %c ${CARD_VERSION} `, "background:#ff8100;color:#fff", "");
}
