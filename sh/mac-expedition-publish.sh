#!/bin/sh
# Publishes the Mac package of the version already released for Windows, without waiting for
# a GitHub Mac: it is built here, and GitHub signs it on Linux, where the update key lives.
#   sh sh/mac-expedition-publish.sh      (from a checkout of claude/project-thread-oe5eai)
set -eu
repo=thisVioletHydra/let_me_in_filter
branch=claude/project-thread-oe5eai
EXPEDITION_VERSION=$( (curl -fsSL "https://github.com/$repo/releases/download/expedition-windows/latest-windows-x86_64.json" || curl -fsSL "https://github.com/$repo/releases/download/expedition-windows/latest.json") |
  node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).version')
export EXPEDITION_VERSION
pubkey=$(gh api "repos/$repo/actions/variables/EXPEDITION_UPDATE_PUBKEY" -q .value)
work=$(mktemp -d)
test -n "$pubkey"
printf '{"version":"%s","plugins":{"updater":{"pubkey":"%s","endpoints":["https://github.com/%s/releases/download/expedition-windows/latest-{{target}}-{{arch}}.json","https://github.com/%s/releases/download/expedition-windows/latest.json"]}}}' "$EXPEDITION_VERSION" "$pubkey" "$repo" "$repo" >"$work/conf.json"
pnpm install --frozen-lockfile
pnpm desktop:build --bundles app --config "$work/conf.json"
COPYFILE_DISABLE=1 tar -czf "$work/Expedition.app.tar.gz" -C src-tauri/target/release/bundle/macos 'Экспедиция.app'
gh release view expedition-mac-staging -R "$repo" >/dev/null 2>&1 ||
  gh release create expedition-mac-staging -R "$repo" --prerelease --latest=false --title 'Mac: на подпись' --notes 'Пакеты для подписи, качать не нужно.'
gh release upload expedition-mac-staging -R "$repo" --clobber "$work/Expedition.app.tar.gz"
mkdir -p mac-release
printf '%s %s\n' "$EXPEDITION_VERSION" "$(shasum -a 256 "$work/Expedition.app.tar.gz" | cut -d' ' -f1)" >mac-release/package.txt
git add mac-release/package.txt
git commit -m "chore(desktop): пакет Mac $EXPEDITION_VERSION на подпись"
git push origin "HEAD:$branch"
rm -rf "$work"
