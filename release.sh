#!/usr/bin/env bash
# Publishes a new version, so that the "Check for updates" button finds it.
#   1. raise `version` and `code` in js/version.js and commit
#   2. run in Git Bash:  bash release.sh "What is new"
set -euo pipefail
cd "$(dirname "$0")"
VER="$(sed -n "s/.*version: '\([0-9.]*\)'.*/\1/p" js/version.js)"
REPO="$(sed -n "s/.*repo: '\([^']*\)'.*/\1/p" js/version.js)"
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
[ -f android/debug.keystore ] || { echo "android/debug.keystore is missing. Without it the update will not install over the old app."; exit 1; }
bash android/build.sh
python - <<'PY'
import zipfile, pathlib
with zipfile.ZipFile('android/build/ItemMaker-web.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for p in [pathlib.Path('index.html'), pathlib.Path('Start Item Maker.bat'), pathlib.Path('tools/start.ps1')] + sorted(q for d in ('css', 'js', 'vendor') for q in pathlib.Path(d).rglob('*') if q.is_file()):
        z.write(p)
PY
git push origin HEAD
gh release create "v$VER" android/ItemMaker.apk android/build/ItemMaker-web.zip --repo "$REPO" --target "$(git rev-parse HEAD)" --title "Item Maker $VER" --notes "${1:-New version}"
