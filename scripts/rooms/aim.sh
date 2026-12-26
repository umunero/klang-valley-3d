#!/usr/bin/env bash
# aim.sh <views.json> <folder> [high|lowest]: pictures from any place to any place, and one sheet of them. In the folder of the game, with the still server running (PORT=5190).
# A view: "name": { "level": 0, "eye": [u, height over the lower rails, v], "at": [u, height, v], "fov": degrees }
T=$(cd "$(dirname "$0")" && pwd)
AIMS=$1 AIMJS=$T/aim.js W=${W:-1280} H=${H:-720} PAGE=http://localhost:${PORT:-5190}/ node "$T/game.mjs" "$T/views/start.json" "$2" "${3:-high}" 2>&1 | grep -v '^ready\|^city' | cut -c1-300
node "$T/grid.mjs" "$2/all.jpg" 2 760 $(node -e 'const v = JSON.parse(require("fs").readFileSync(process.argv[1])); console.log(Object.keys(v).map((n) => `${process.argv[2]}/${n}.jpg`).join(" "))' "$1" "$2")
