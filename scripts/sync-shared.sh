#!/usr/bin/env bash
# Copies /shared (single source of truth for models, roles, endpoints, API
# client and mock) into both apps so web and mobile can never drift apart.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
for target in "$ROOT/web/src/shared" "$ROOT/mobile/src/shared"; do
  rm -rf "$target"
  mkdir -p "$target"
  cp "$ROOT"/shared/*.ts "$target"/
done
# Tests only run from the web project (Vitest).
rm -f "$ROOT/mobile/src/shared/shared.test.ts"
echo "Synced shared/ -> web/src/shared and mobile/src/shared"
