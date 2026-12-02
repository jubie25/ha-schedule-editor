#!/usr/bin/env bash
# Run the card browser test in headless Chrome/Chromium.
#   tests/frontend/run.sh                 run wide (en, de) and phone layout, exit 1 on failures
#   tests/frontend/run.sh shots [dir]     additionally write screenshots (wide.png, phone.png; default dir: tests/frontend/shots)
# Set CHROME to the browser binary if it is not found automatically.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"

find_chrome() {
  for c in "${CHROME:-}" google-chrome google-chrome-stable chromium chromium-browser \
    "/c/Program Files/Google/Chrome/Application/chrome.exe" \
    "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"; do
    [ -n "$c" ] && command -v "$c" >/dev/null 2>&1 && { echo "$c"; return; }
    [ -n "$c" ] && [ -x "$c" ] && { echo "$c"; return; }
  done
  echo "No Chrome/Chromium found; set CHROME" >&2
  exit 2
}
chrome="$(find_chrome)"
profile="$(mktemp -d)"
trap 'rm -rf "$profile"' EXIT

# file:// URL for this folder (also on Git Bash for Windows)
if command -v cygpath >/dev/null 2>&1; then base="file:///$(cygpath -m "$here")"; else base="file://$here"; fi
flags=(--headless=new --disable-gpu --no-first-run --no-sandbox --hide-scrollbars
  --allow-file-access-from-files --virtual-time-budget=15000 --user-data-dir="$profile")

failed=0
for query in "width=900&lang=en" "width=900&lang=de" "width=348&lang=en" "width=348&lang=de"; do
  dom="$("$chrome" "${flags[@]}" --dump-dom "$base/card.test.html?$query" 2>/dev/null || true)"
  results="$(printf '%s' "$dom" | sed -n '/<div id="results">/,/<\/div>/p' | sed 's/<[^>]*>//g')"
  summary="$(printf '%s\n' "$results" | grep '^RESULT:' || echo 'RESULT: no output')"
  echo "[$query] $summary"
  printf '%s\n' "$results" | grep -E '^(FAIL|ERROR)' || true
  case "$summary" in *", 0 failed") ;; *) failed=1 ;; esac
done

if [ "${1:-}" = "shots" ]; then
  out="${2:-$here/shots}"
  mkdir -p "$out"
  outw="$out"; command -v cygpath >/dev/null 2>&1 && outw="$(cygpath -m "$out")"
  "$chrome" "${flags[@]}" --window-size=940,1100 --screenshot="$outw/wide.png" "$base/card.test.html?width=900&lang=de&dialog=1" 2>/dev/null || true
  "$chrome" "${flags[@]}" --window-size=500,900 --screenshot="$outw/phone.png" "$base/card.test.html?width=348&lang=de&dialog=1" 2>/dev/null || true
  echo "Screenshots in $out"
fi
exit "$failed"
