#!/usr/bin/env bash
# Ink visual-regression / show-me-the-page snapshot tool.
#
# Drives headless Chrome (bundled with the Google Chrome app, no install
# needed) against your already-running dev server on localhost:3000.
# Captures each route at two viewports (desktop + mobile) into ./screenshots/.
#
# Usage:
#   scripts/snap.sh                # all routes, both viewports
#   scripts/snap.sh desktop        # desktop only
#   scripts/snap.sh mobile         # mobile only
#   scripts/snap.sh /today /momo   # specific routes (defaults to both viewports)
#
# Requires Google Chrome at /Applications/Google Chrome.app.
# Assumes a dev server already listening on http://localhost:3000.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/screenshots"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
BASE="http://localhost:3000"
# Each Chrome invocation gets its own fresh temp profile. Persistent profiles
# fight with the user's main Chrome over Singleton locks on macOS — way more
# trouble than the (small) win of skipping the Onboarding modal once.

if [[ ! -x "$CHROME" ]]; then
  echo "Chrome not found at $CHROME — install Google Chrome or edit this script."
  exit 1
fi

# The routes worth eyeballing on every change.
ROUTES_DEFAULT=(
  /today
  /practice
  /practice/tone-sleuth
  /momo
  /momo/diary
  /profile
  /write/diary
  /write
  /read
)

# Parse args
VIEWPORT="both"
ROUTES=()
for arg in "$@"; do
  case "$arg" in
    desktop|mobile|both) VIEWPORT="$arg" ;;
    /*) ROUTES+=("$arg") ;;
    *) echo "skip: $arg"; ;;
  esac
done

if [[ ${#ROUTES[@]} -eq 0 ]]; then
  ROUTES=("${ROUTES_DEFAULT[@]}")
fi

# Make sure the server's actually up before we waste time.
if ! curl -fsS --max-time 3 -o /dev/null "$BASE/"; then
  echo "No dev server at $BASE — run 'npm run dev' first."
  exit 1
fi

# NOTE: The Onboarding modal will appear on the first viewing of any route
# in a fresh profile. If that's a problem for your screenshots, visit
# /__snap_init.html in your normal browser once (sets the onboarding flag),
# then use a real screenshotting tool against that browser instead.

snap() {
  local route="$1" viewport="$2" w h folder
  case "$viewport" in
    desktop) w=1440 h=900;  folder="desktop" ;;
    mobile)  w=390  h=844;  folder="mobile"  ;;
    *) echo "bad viewport $viewport"; return 1 ;;
  esac
  local safe="${route#/}"
  safe="${safe//\//_}"
  [[ -z "$safe" ]] && safe="root"
  local out_dir="$OUT/$folder"
  mkdir -p "$out_dir"
  local out_file="$out_dir/$safe.png"

  echo "  $viewport ${w}x${h}  →  $out_file"

  # Fresh ephemeral profile per snap → no Singleton lock contention.
  local prof
  prof="$(mktemp -d -t ink-snap-XXXXXX)"
  # Wall-clock timeout (15s) implemented in pure bash since macOS doesn't
  # ship `timeout` by default. Headless Chrome on macOS can wedge if the
  # renderer can't tear down cleanly — without the kill it hangs forever.
  (
    "$CHROME" \
      --headless=new \
      --disable-gpu \
      --hide-scrollbars \
      --no-first-run \
      --no-default-browser-check \
      --user-data-dir="$prof" \
      --window-size="${w},${h}" \
      --virtual-time-budget=5000 \
      --screenshot="$out_file" \
      "$BASE$route$( [[ "$route" == *"?"* ]] && echo "&noOnboard=1" || echo "?noOnboard=1" )" \
      >/dev/null 2>&1 &
    local pid=$!
    local waited=0
    while kill -0 "$pid" 2>/dev/null && (( waited < 15 )); do
      sleep 1
      waited=$((waited + 1))
    done
    if kill -0 "$pid" 2>/dev/null; then
      kill -9 "$pid" 2>/dev/null
      echo "    (timeout 15s — killed)"
    fi
  )
  rm -rf "$prof"

  if [[ ! -s "$out_file" ]]; then
    echo "    (empty / failed — server is up?)"
  fi
}

echo "→ Snapping ${#ROUTES[@]} route(s), viewport=$VIEWPORT"
for r in "${ROUTES[@]}"; do
  echo "$r"
  case "$VIEWPORT" in
    desktop) snap "$r" desktop ;;
    mobile)  snap "$r" mobile ;;
    both)    snap "$r" desktop; snap "$r" mobile ;;
  esac
done

echo
echo "Done. Open: $OUT"
