#!/usr/bin/env bash
# search.sh <folder for the results> [port]: both searches (leaks.js, gaps.js) in all sets, two at a time: about 5 minutes with a graphics chip. ATONCE=1 one after the other.
# Start it in the folder of the game, with the still server running (npx vite --mode still --port 5190 --strictPort). LEVEL=lowest for weak devices.
T=$(cd "$(dirname "$0")" && pwd); D=$1; PORT=${2:-5190}; mkdir -p "$D"
one() { SAVE="$D/$1-$2.json" AFTER="$(sed "s/__SET__/$2/" "$T/$1.js")" PAGE=http://localhost:$PORT/ node "$T/game.mjs" "$T/views/start.json" "$D/pictures" "${LEVEL:-high}" > "$D/$1-$2.log" 2>&1; }
for pair in "platform0 platform1" "rides ways" "hall"; do for tool in leaks gaps; do
  for set in $pair; do if [ "${ATONCE:-2}" = 1 ]; then one $tool $set; else one $tool $set & fi; done
  wait
done; done
for f in "$D"/leaks-*.json "$D"/gaps-*.json; do echo "== $f"; TOP=${TOP:-12} python3 "$T/leaks.py" "$f" | cut -c1-230; done
