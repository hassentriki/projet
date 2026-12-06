#!/usr/bin/env bash
# Generates the native Android project with the official React Native CLI and
# overlays this repo's source on top of it. Run once from the repo root:
#   bash scripts/bootstrap-mobile.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/mobile-app"
APP_NAME="IoTMonitor"

bash "$ROOT/scripts/sync-shared.sh"

if [ ! -d "$DEST" ]; then
  npx --yes @react-native-community/cli@latest init "$APP_NAME" --directory "$DEST" --skip-git-init
fi

rm -rf "$DEST/src"
cp -R "$ROOT/mobile/src" "$DEST/src"
cp "$ROOT/mobile/App.tsx" "$ROOT/mobile/index.js" "$DEST/"

cd "$DEST"
npm install \
  @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs \
  react-native-screens react-native-safe-area-context react-native-svg \
  @react-native-async-storage/async-storage \
  @react-native-firebase/app @react-native-firebase/messaging

cat <<'EOF'

Mobile project ready in mobile-app/.
Remaining manual steps (Firebase / Android) are in README.md, section
"Mobile: Firebase setup". Then run:  cd mobile-app && npx react-native run-android
EOF
