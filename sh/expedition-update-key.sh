#!/bin/sh
# One time: creates the key that signs updates of «Экспедиция» and puts it straight
# into GitHub. The private half is never printed and is removed from this computer.
set -eu
repo=thisVioletHydra/let_me_in_filter
if gh secret list --repo "$repo" | grep -q '^TAURI_SIGNING_PRIVATE_KEY'; then
  echo "Ключ уже есть, новый не создаю: со сменой ключа установленные программы перестанут обновляться."
  exit 0
fi
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
pnpm dlx @tauri-apps/cli@2 signer generate --ci -p '' -w "$dir/key" >/dev/null 2>&1
test -s "$dir/key" && test -s "$dir/key.pub"
gh secret set TAURI_SIGNING_PRIVATE_KEY --repo "$repo" < "$dir/key"
gh variable set EXPEDITION_UPDATE_PUBKEY --repo "$repo" < "$dir/key.pub"
echo "Готово: закрытый ключ в секретах GitHub, открытый в переменной EXPEDITION_UPDATE_PUBKEY."
