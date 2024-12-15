# let_me_in_filter

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.1.38. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.

# First header

Последовательность работы скриптов:
1. Скрининг котировок. Данные сохраняются в `download/currency-history`

```
bun screening
```

2. Фильтрация котировок. Данные сохраняются в `download/currency-history-filtered`

```
bun filter
```
