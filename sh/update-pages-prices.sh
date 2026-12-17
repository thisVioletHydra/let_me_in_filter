#!/bin/sh
set -eu

market=pages-data/market.json
filter=pages-data/let_me_in.filter

if [ "$(git branch --show-current)" != main ]; then
  printf '%s\n' 'Запусти обновление цен из ветки main.' >&2
  exit 1
fi

git fetch origin main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse FETCH_HEAD)" ]; then
  printf '%s\n' 'Синхронизируй локальный main с origin/main перед обновлением цен.' >&2
  exit 1
fi

if [ -n "$(git status --porcelain -- "$market" "$filter")" ]; then
  printf '%s\n' 'В файлах публикации есть локальные правки. Сохрани их перед обновлением цен.' >&2
  exit 1
fi

temporary=$(mktemp -d pages-data/.prices.XXXXXX)
trap 'rm -- "$temporary/market.json" "$temporary/let_me_in.filter" 2>/dev/null || :; rmdir -- "$temporary"' EXIT
pnpm filter --save-market "$temporary/market.json" --output "$temporary/let_me_in.filter"

mv -- "$temporary/market.json" "$market"
mv -- "$temporary/let_me_in.filter" "$filter"
git commit --only -m 'chore: update published Loot Studio prices' -- "$market" "$filter"
git push origin HEAD:refs/heads/main
