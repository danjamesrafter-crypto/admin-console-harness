#!/bin/bash
# Builds index.html (single self-contained page) from src/. Needs: npm ci (esbuild, react UMD).
set -e
cd "$(dirname "$0")"
VERSION=$(node -p "require('./package.json').version")
BUILT=$(date -u +%Y-%m-%dT%H:%MZ)
COMMIT=$(git rev-parse --short HEAD 2>/dev/null || echo nogit)
if [ -n "$(git status --porcelain -- src tools vendor package.json 2>/dev/null)" ]; then COMMIT="$COMMIT-dirty"; fi
if [ "$1" = "--release" ] && [[ "$COMMIT" == *dirty* || "$COMMIT" == nogit ]]; then echo "release refused: commit src first"; exit 1; fi
mkdir -p out
node_modules/.bin/esbuild src/app.jsx --bundle --format=iife --jsx-factory=React.createElement --jsx-fragment=React.Fragment --loader:.json=json --loader:.py=text --minify \
  --define:__VERSION__="\"$VERSION\"" --define:__BUILT__="\"$BUILT\"" --define:__COMMIT__="\"$COMMIT\"" --outfile=out/app.js
python3 -I tools/tools_html.py "$VERSION"
echo "built admin-console $VERSION ($COMMIT)"
