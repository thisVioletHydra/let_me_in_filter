# Let Me In Filter

Генератор лут-фильтра для Path of Exile 2 1.0. По умолчанию берёт текущую торговую лигу из poe.ninja и записывает `generated/let_me_in.filter`.

Требуются Node.js 24+ и pnpm. Для генератора достаточно стандартной библиотеки Node.js.

```sh
pnpm filter
pnpm filter --league Standard --output generated/standard.filter
pnpm filter --save-market generated/market.json
pnpm filter --market generated/market.json --output generated/let_me_in.filter
pnpm test:filter
```

В игре открой папку через **Options → Game → Item Filter** и положи туда файл. Можно сразу передать путь к файлу в этой папке через `--output`. Чтобы актуализировать подсветку, запусти генератор снова и перезагрузи фильтр в меню игры.

Рыночные правила работают с котировками 15 категорий биржи. Цена одной единицы в Divine Orb определяет один из восьми уровней подсветки. Для необработанных камней учитывается уровень. Обычные базы экипировки и уникальные предметы обрабатываются статическими правилами в `itemFilter/originFilter.filter`.

Файл заменяется только после получения котировок и успешной генерации. Для повторной сборки без сети можно использовать сохранённый снимок. Лига и время снимка записываются в заголовок фильтра.

## Архитектура

| Папка | Назначение |
| --- | --- |
| `src/` | Интерфейс Loot Studio на Vue. |
| `studio/` | Локальный HTTP API, ресурсы студии и симулятор дропа. |
| `market/` | Контракт и загрузка котировок, валютные курсы и расчёт рыночных тиров. |
| `itemFilter/` | CLI, генерация, разбор и проверка синтаксиса фильтра. |
| `legacy/currency/` | Старый пайплайн Bun с историей котировок в `db/exile.sqlite`. |

`pnpm filter --save-market generated/market.json` сохраняет общий снимок. Студия читает его через локальный API, а генератор использует тот же снимок при запуске с `--market generated/market.json`. Оба используют котировки в Divine и общие границы тиров из `market/`. Для этого пути SQLite не требуется.

[Изменения фильтров GGG в 1.0](https://pathofexile2.com/news/1420) · [API poe.ninja](https://poe.ninja/docs/api)

## Локальный редактор

```sh
pnpm studio
```

Открой [Loot Studio](http://127.0.0.1:5173/). Редактор читает `Documents/My Games/Path of Exile 2/let_me_in.filter`, показывает правила по группам и записывает изменения туда же по кнопке **Сохранить в игру**. После сохранения обнови выбранный фильтр в настройках PoE 2. Перед заменой предыдущая версия сохраняется рядом как `let_me_in.filter.bak`.

Используй поиск по названию, чтобы найти предмет. Из группового правила можно вынести один предмет и настроить его отдельно. Цвета, размер подписи и эффекты можно применить к целой группе. Порядок правил меняется стрелками. Вкладка «Код» показывает, что получит игра. Импорт и экспорт работают с обычными файлами `.filter`.

В шапке видны цена Mirror в Divine и обратные курсы Chaos и Exalted за один Divine. Кнопка **Цены** рядом с рыночными уровнями открывает диапазон и медиану котировок SS–F. Переключатель меняет валюту таблицы, подписей тиров и цены предмета. Время снимка указано по Бишкеку.

**Проверить дроп** прогоняет выбранный предмет через правила сверху вниз, включая `Continue`, и показывает итоговые подпись, луч, звук и метку миникарты. Параметры предмета можно подставить вручную. Сложные условия, которые симулятор не умеет оценить, показываются как неопределённость. Динамик рядом с подписью проигрывает выбранный штатный сигнал. Локальные WAV в `public/game-alerts/` декодированы из `FMOD/Desktop/Four_ItemFilter.bank` установленной PoE 2 по именам `AlertSound_01`–`AlertSound_16`. Файлы предназначены для локального предпросмотра. В самом фильтре сохраняется штатная команда `PlayAlertSound` или `PlayAlertSoundPositional` с номером и громкостью.

Кнопка **Проверить синтаксис** показывает ошибки и предупреждения с номерами строк. Ошибки блокируют сохранение в игру и экспорт. Та же проверка работает в генераторе и отдельно через `pnpm filter:check [путь-к-фильтру]`. Каталог точных имён собран из публичных списков предметов PoE 2 для 1.0. Имена, которых там нет, отмечаются предупреждением. Локальная проверка не запускает игровой парсер и не открывает файлы из команд `Import`.

Иконки валюты и наград синхронизируются из каталога poe.ninja командой `pnpm studio:icons`. Для конвертации PNG и JPEG при синхронизации нужен `cwebp` (`brew install webp`). Иконки хранятся в WebP в локальном кэше `public/item-icons/` и используются в списке предметов и на сцене. После синхронизации обнови страницу редактора.

Если папка игры расположена иначе, запусти редактор с `LOOT_STUDIO_FILE`, указав полный путь к файлу фильтра. Запуск редактора и сохранение работают через loopback. Сеть нужна только для обновления котировок через `pnpm filter`. Чтобы отредактировать новый снимок, импортируй `generated/let_me_in.filter` в редактор.

<details>
<summary>История проекта и старый пайплайн котировок</summary>

## Описание структуры проекта

## 📂 Структура папок

| Папка       | Описание                                                                                        |
|-------------|-------------------------------------------------------------------------------------------------|
| **@types**  | Содержит типы TypeScript для типизации данных и интерфейсов.                                    |
| **legacy/currency** | Старые скрипты Bun и подключение к SQLite. |
| **dev**     | Папка для отладки и тестирования кода.                                                          |
| **download**| Хранилище для собранных данных, загруженных из интернета.                                       |
| **itemFilter** | Генератор фильтра и правила PoE 2.                             |
| **libs**    | Сторонние библиотеки и модули, используемые в проекте, но не включенные в `node_modules`.       |
| **utils**   | Вспомогательные глобальные функции и утилиты, доступные только для чтения.                      |
| **web**     | Функции для скрепинга веб-страниц, специфичные для poe2.                                        |
| **src**     | Фронтенд часть проекта, написанная на Vue.js.                                                   |

## Последовательность работы скриптов:
1. Скрининг котировок. Данные сохраняются в `download/currency-history`

```
pnpm screening
```

2. Фильтрация котировок. Данные сохраняются в `download/currency-history-filtered`

```
pnpm filter:legacy
```

Высчитывается средняя цена предложений и удаляются предложения которые выше 33% от средней цены.

3. Генерация `generate/exchange-currency.json`.

Используются данные отфильтрованные в предыдущем шаге.

Рассчитываются коэффициенты курса и стока. Расчитывается сила стока каждого предложения, какую часть стока в офере занимает по отношению к сумме всех стоков.

Если в офере сила стока 51% и выше, то используется коэффициент курса этого предложения.

Иначе, высчитывается средний уровень стока - 30%. У кого сила стока меньше фильтруются.

И с новыми данными проделывается расчёт среднего коэффицента курса. Средний коэффициент курса и используетя как результат.

```
pnpm generate-exchange
```
chmod +x script.sh

alexcvzz.vscode-sqlite - cmd + shift + p -> open db

### db using example

```js
import { goods } from './legacy/currency/utils.ts'
import type { Goods } from './legacy/currency/utils.ts'

const goodsExample = [
  // ...
  {
    title: 'Expedition Coinage & Artifacts',
    group_id: 'expedition', // этот используется ключ в бд
    items: [
      'exotic-coinage',
      'broken-circle-artifact',
      'black-scythe-artifact',
      'order-artifact',
      'sun-artifact',
    ],
  },
  // ...
]
```

```ts
import type { DbOffer, Offer } from '~~@types/currency-json';
import { db } from './legacy/currency/connect.ts';

async function scripts() {
  try {
    const query = db.query(`
      SELECT * FROM exchange_offers WHERE date = '22.01.2025' AND group_id = 'currency'`);
    const data = query.all() as DbOffer[];
    console.log('data', data);
  } catch (error) {
    console.error('Error', error);
  } finally {
    db.close();
  }
}
```

example

```ts
import type { DbOffer, Offer } from '~~@types/currency-json';
import { readdir } from 'node:fs/promises';
import { getCurrentDate, goods } from './legacy/currency/utils.ts';
import { db } from './legacy/currency/connect.ts';
import { sleep } from '~~utils/sleep';

async function scripts() {
  const currentDate = getCurrentDate();

  for (const good of goods) {
    const query = db.query(`
      SELECT * FROM currency_offers WHERE date = $currentDate AND group_id = $good
      `);

    const offers = query.all({
      $currentDate: currentDate,
      $good: good.group_id,
    }) as DbOffer[];

    console.log('offers', offers);
    await sleep(4000);
  }
}

scripts().then().catch(console.error);
```

</details>
