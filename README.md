# Описание структуры проекта

## 📂 Структура папок

| Папка       | Описание                                                                                        |
|-------------|-------------------------------------------------------------------------------------------------|
| **@types**  | Содержит типы TypeScript для типизации данных и интерфейсов.                                    |
| **api**     | Серверная часть проекта, включающая API и логику бекенда.                                       |
| **dev**     | Папка для отладки и тестирования кода.                                                          |
| **download**| Хранилище для собранных данных, загруженных из интернета.                                       |
| **itemFilter** | Код для генерации фильтров на основе данных, собранных сервером.                             |
| **libs**    | Сторонние библиотеки и модули, используемые в проекте, но не включенные в `node_modules`.       |
| **utils**   | Вспомогательные глобальные функции и утилиты, доступные только для чтения.                      |
| **web**     | Функции для скрепинга веб-страниц, специфичные для poe2.                                        |
| **src**     | Фронтенд часть проекта, написанная на Vue.js.                                                   |

## Последовательность работы скриптов:
1. Скрининг котировок. Данные сохраняются в `download/currency-history`

```
bun screening
```

2. Фильтрация котировок. Данные сохраняются в `download/currency-history-filtered`

```
bun filter
```

Высчитывается средняя цена предложений и удаляются предложения которые выше 33% от средней цены.

3. Генерация `generate/exchange-currency.json`.

Используются данные отфильтрованные в предыдущем шаге.

Рассчитываются коэффициенты курса и стока. Расчитывается сила стока каждого предложения, какую часть стока в офере занимает по отношению к сумме всех стоков.

Если в офере сила стока 51% и выше, то используется коэффициент курса этого предложения.

Иначе, высчитывается средний уровень стока - 30%. У кого сила стока меньше фильтруются.

И с новыми данными проделывается расчёт среднего коэффицента курса. Средний коэффициент курса и используетя как результат.

```
bun generate-exchange
```
chmod +x script.sh

alexcvzz.vscode-sqlite - cmd + shift + p -> open db

### db using example

```js
import { goods } from '~~api/currency/utils'
import type { Goods } from '~~api/currency/utils'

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
import { db } from '~~db/connect';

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
import { getCurrentDate, goods } from '~~api/currency/utils';
import { db } from '~~db/connect';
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
