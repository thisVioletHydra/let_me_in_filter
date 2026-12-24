#!/bin/sh
# Builds «Экспедиция», signs it with this Mac's own certificate and installs it.
# The same certificate every time keeps the screen recording permission.
set -eu
identity=$(security find-identity -v -p codesigning | awk 'NR==1 && $2 ~ /^[0-9A-F]+$/ {print $2}')
[ -n "$identity" ] || { echo "Нет сертификата подписи Apple Development" >&2; exit 1; }
APPLE_SIGNING_IDENTITY="$identity" pnpm exec tauri build --bundles app
built="${CARGO_TARGET_DIR:-src-tauri/target}/release/bundle/macos/Экспедиция.app"
pkill -x expedition || true
rm -rf "$HOME/Applications/Экспедиция.app"
mv "$built" "$HOME/Applications/"
open "$HOME/Applications/Экспедиция.app"
