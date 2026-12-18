#!/usr/bin/env bash
# make_voice.sh — creates the spoken medicine alarm ("Voice" alarm sound) on your Mac.
#
#   ./make_voice.sh                       # uses the best English voice on this Mac
#   ./make_voice.sh --name Alisha         # name spoken in the alarm (default: Alisha)
#   ./make_voice.sh --voice "Samantha"    # pick a voice  (see: ./make_voice.sh --list)
#   ./make_voice.sh --text "Your words"   # say anything you like
#   ./make_voice.sh --file ~/Desktop/my-voice.m4a   # use YOUR OWN recording instead
#
# The result is saved into the app as android/app/src/main/res/raw/mycare_voice.wav
# (and www/sounds/ for the in-app preview). Commit + push afterwards to build it.
set -euo pipefail
cd "$(dirname "$0")"

NAME="Alisha"; VOICE=""; TEXT=""; FILE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --name) NAME="$2"; shift 2 ;;
    --voice) VOICE="$2"; shift 2 ;;
    --text) TEXT="$2"; shift 2 ;;
    --file) FILE="$2"; shift 2 ;;
    --list) say -v '?' | grep -E 'en_(US|GB|AU|IE|IN|ZA)' ; exit 0 ;;
    -h|--help) sed -n 2,11p "$0"; exit 0 ;;
    *) echo "Unknown option: $1"; exit 1 ;;
  esac
done

command -v afconvert >/dev/null || { echo "✖ This script needs macOS (afconvert/say)."; exit 1; }
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
OUT_RAW="android/app/src/main/res/raw/mycare_voice.wav"
OUT_WWW="www/sounds/mycare_voice.wav"

if [[ -n "$FILE" ]]; then
  [[ -f "$FILE" ]] || { echo "✖ File not found: $FILE"; exit 1; }
  echo "💗 Using your own recording: $FILE"
  afconvert -f WAVE -d LEI16@22050 -c 1 "$FILE" "$TMP/voice.wav"
else
  [[ -n "$TEXT" ]] || TEXT="${NAME}, it's time for your medicine. [[slnc 250]] You're doing wonderfully. Take care of yourself, and the little one."
  if [[ -z "$VOICE" ]]; then
    AVAILABLE="$(say -v '?')"
    for v in "Ava (Premium)" "Zoe (Premium)" "Allison (Enhanced)" "Ava (Enhanced)" "Zoe (Enhanced)" "Samantha (Enhanced)" "Serena (Premium)" "Kate (Enhanced)" "Samantha" "Karen" "Moira" "Tessa"; do
      if grep -qF "$v " <<<"$AVAILABLE"; then VOICE="$v"; break; fi
    done
    VOICE="${VOICE:-Samantha}"
  fi
  echo "💗 Recording with voice: $VOICE"
  say -v "$VOICE" -r 160 -o "$TMP/voice.aiff" "$TEXT"
  afconvert -f WAVE -d LEI16@22050 -c 1 "$TMP/voice.aiff" "$TMP/voice.wav"
fi

# Put a soft chime in front of the voice (python3 ships with Xcode command line tools)
if command -v python3 >/dev/null && [[ -f tools/intro_chime.wav ]]; then
  python3 - "$TMP/voice.wav" tools/intro_chime.wav "$TMP/final.wav" <<'PY'
import sys, wave
voice, chime, out = sys.argv[1:4]
def frames(p):
    with wave.open(p, 'rb') as w:
        assert w.getframerate() == 22050 and w.getsampwidth() == 2 and w.getnchannels() == 1, p
        return w.readframes(w.getnframes())
data = frames(chime) + b'\x00\x00' * int(22050 * 0.15) + frames(voice) + b'\x00\x00' * int(22050 * 0.3)
with wave.open(out, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050); w.writeframes(data)
PY
else
  cp "$TMP/voice.wav" "$TMP/final.wav"
fi

cp "$TMP/final.wav" "$OUT_RAW"
cp "$TMP/final.wav" "$OUT_WWW"
SECS=$(afinfo "$OUT_RAW" | awk '/estimated duration/ {printf "%.1f", $3}')
echo "✔ Voice alarm saved (${SECS}s): $OUT_RAW"
echo "▶ Listening once…"; afplay "$OUT_RAW" || true
echo
echo "Next: git add -A && git commit -m \"Voice alarm\" && git push"
