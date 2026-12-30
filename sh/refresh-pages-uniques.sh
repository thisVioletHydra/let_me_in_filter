#!/bin/sh
set -eu

snapshot=src/shared/data/uniques.json
previous=$(mktemp)
trap 'rm -f "$previous"' EXIT

# Pages builds start with a clean checkout. Keep the latest successful snapshot as a fallback.
if curl -fsSL --retry 2 --max-time 20 "https://thisviolethydra.github.io/let_me_in_filter/uniques.json?run=${GITHUB_RUN_ID:-local}" -o "$previous" &&
  jq -e --slurpfile local "$snapshot" '
    (.items | type == "array" and length > 0) and
    (.fetchedAt | type == "string") and .fetchedAt > $local[0].fetchedAt
  ' "$previous" >/dev/null; then
  cp "$previous" "$snapshot"
fi

# Refresh on every build so mod text and descriptions follow the league's current patch.
# The updater only replaces the snapshot after all categories have loaded.
if ! pnpm uniques:update; then
  echo "::warning::Could not refresh uniques. Keeping the last snapshot."
fi
jq -r '"Unique snapshot: \(.fetchedAt), \(.items | length) items"' "$snapshot"
