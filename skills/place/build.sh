#!/usr/bin/env bash
# Build and run one generator: bash build.sh <my_piece.blood> [its arguments]. Its folder may hold more .blood files it uses. The file begins with `namespace place.<its name>`.
# With no file it builds the tool itself, place.exe. Blood and clang must be on PATH.
# Not Blood: it only copies files together and calls the compiler.
set -e; H="$(cd "$(dirname "$0")" && pwd)"
if [ $# = 0 ]; then cd "$H/engine" && exec blood build place.tool.main --release -o "$H/place.exe"; fi
F="$1"; N="$(basename "$F" .blood)"; shift; D="$(cd "$(dirname "$F")" && pwd)/.build"
[ ! -e "$H/engine/$N.blood" ] || { echo "the engine has a $N.blood: take another file name"; exit 1; }
mkdir -p "$D/place"; rm -f "$D"/place/*.blood; cp "$H"/engine/*.blood "$(dirname "$F")"/*.blood "$D/place/"; rm -f "$D"/place/*tests.blood
(cd "$D/place" && blood build "place.$N.main" --release -o "$D/$N.exe"); "$D/$N.exe" "$@"
