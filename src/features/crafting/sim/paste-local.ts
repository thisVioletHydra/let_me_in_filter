import type { CraftData } from './data.ts';

import { localStats } from './paste-local-stats.ts';

const labels: Record<string, string> = {
  'класс предмета': 'Item Class',
  'класс предметов': 'Item Class',
  'класс': 'Item Class',
  'уровень предмета': 'Item Level',
  'качество': 'Quality',
  'требования': 'Requirements',
  'требуется': 'Requires',
  'требует': 'Requires',
  'уровень': 'Level',
  'уровень персонажа': 'Level',
  'сила': 'Str',
  'сил': 'Str',
  'ловкость': 'Dex',
  'ловк': 'Dex',
  'интеллект': 'Int',
  'инт': 'Int',
  'гнезда': 'Sockets',
  'энергетический щит': 'Energy Shield',
  'броня': 'Armour',
  'уклонение': 'Evasion',
  'рейтинг уклонения': 'Evasion',
  'шанс блока': 'Block Chance',
  'шанс заблокировать': 'Block Chance',
  'физический урон': 'Physical Damage',
  'урон от стихий': 'Elemental Damage',
  'урон от огня': 'Fire Damage',
  'урон от холода': 'Cold Damage',
  'урон от молнии': 'Lightning Damage',
  'урон хаосом': 'Chaos Damage',
  'атак в секунду': 'Attacks per Second',
  'шанс критического удара': 'Critical Hit Chance',
  'дух': 'Spirit',
  'примечание': 'Note',
};
const states: Record<string, string> = { осквернено: 'Corrupted', отражено: 'Mirrored', отзеркалено: 'Mirrored', освящено: 'Sanctified', 'не опознано': 'Unidentified', 'зеркальная копия': 'Mirrored', копия: 'Mirrored', 'расколотый предмет': 'Fractured Item' };
const tags: Record<string, string> = { собственное: 'implicit', неявное: 'implicit', руна: 'rune', зачарование: 'enchant', расколотое: 'fractured', расколото: 'fractured', созданное: 'crafted', очерненное: 'desecrated' };
const clean = (line: string) => line.toLowerCase().replace(/ё/gu, 'е').replace(/\s+/gu, ' ').trim();
const cyrillic = /[а-яё]/iu;
const classOnly = /^(?:фокус|кольцо|амулет|пояс|жезл|посох|щит|шлем|перчатки|сапоги)$/iu;

function service(line: string) {
  const match = /^([^:]+):\s*(.*)$/u.exec(line);
  if (match === null || match === undefined)
    return states[clean(line)];

  const [, label, value] = match;
  const name = clean(label!);
  if (/^качество(?: \([^)]+\))?$/u.test(name))
    return 'Quality: ' + value;

  if (name === 'редкость') {
    const found = /^(обычн|нормальн|волшебн|магическ|редк|уникальн)/u.exec(clean(value!))?.[1];
    const names: Record<string, string> = { обычн: 'Normal', нормальн: 'Normal', волшебн: 'Magic', магическ: 'Magic', редк: 'Rare', уникальн: 'Unique' };

    return found ? 'Rarity: ' + names[found] : undefined;
  }

  return labels[name] ? labels[name] + ': ' + value : undefined;
}

function titleBase(data: CraftData, line: string) {
  const title = clean(line);
  const choices = data.bases.flatMap((base) => {
    const alias = base.ru && clean(base.ru);
    const pos = alias ? title.indexOf(alias) : -1;
    if (!alias || pos < 0)
      return [];

    if (/[\p{L}\p{N}]/u.test(title[pos - 1] ?? '') || /[\p{L}\p{N}]/u.test(title[pos + alias.length] ?? ''))
      return [];

    return [{ base, alias, pos }];
  }).sort((a, b) => b.alias.length - a.alias.length);
  const best = choices[0];
  if (best === null || best === undefined)
    return undefined;

  if (choices.some(it => it.alias.length === best.alias.length && it.base.name !== best.base.name))
    return 'ambiguous' as const;

  return { base: best.base, title: title.slice(0, best.pos) + best.base.name + title.slice(best.pos + best.alias.length), decorated: title !== best.alias };
}

export function localPaste(data: CraftData, input: string[]): string[] | string {
  if (!input.some(line => cyrillic.test(line)))
    return input;

  const lines = input.map(line => service(line) ?? line);
  if (lines.some(line => clean(line).startsWith('редкость:')))
    return 'Не удалось определить редкость предмета. Скопируй его в игре через Ctrl+C.';

  const end = lines.findIndex(line => /^[-]{3,}|^[^:]+:/u.test(line) && !/^(?:Rarity|Item Class):/iu.test(line));
  const titles = lines.slice(0, end < 0 ? lines.length : end);
  let base: CraftData['bases'][number] | undefined;
  let titleIndex = -1;

  for (const [item, title] of [...titles.entries()].reverse()) {
    // The standalone type below a trade title is not the name of the item.
    if (item > 0 && classOnly.test(title))
      continue;

    if (title.includes(':'))
      continue;

    const found = titleBase(data, title);
    if (found === 'ambiguous')
      return 'Название совпало с несколькими базами. Вставь точное английское название.';

    if (found) {
      if (found.decorated && !lines.some(line => /^Rarity:/iu.test(line)))
        return 'В тексте нет редкости предмета. Скопируй его в игре через Ctrl+C вместе со строкой «Редкость».';

      lines[item] = found.title;
      base = found.base;
      titleIndex = item;
      break;
    }
  }

  if (lines.includes('Rarity: Unique') && (base || input.some(line => clean(line).startsWith('редкость:'))))
    return 'Для уникальных вещей пока нужна копия на английском: иначе часть особых свойств может потеряться.';

  // Unidentified items hide properties; the emulator cannot safely recover their state.
  if (lines.some(line => /^не\s?опознано(?:\s*\(.*\))?$/iu.test(line) || line === 'Unidentified'))
    return 'Свойства неопознанного предмета скрыты. Опознай его и скопируй снова.';

  // Unknown advanced headers can change the affix side or lock; never discard them.
  const unsupported = lines.find(line => line.startsWith('{') && cyrillic.test(line));
  if (unsupported)
    return 'Не удалось распознать тип свойства. Вставь обычную копию через Ctrl+C вместо Ctrl+Alt+C.';

  const translate = localStats(data, base);
  const footer = lines.findIndex(line => /^(?:запрашиваемая цена|цена):/iu.test(line));

  const translated = (footer < 0 ? lines : lines.slice(0, footer)).map((line, index) => {
    if (!cyrillic.test(line))
      return line;

    if (index === titleIndex + 1 && base && classOnly.test(line))
      return base.cls;

    if (/^Знак повелителя Бездны$/iu.test(line))
      return 'Mark of the Abyssal Lord';

    const marker = /\s+\(([^()]+)\)$/u.exec(line);
    const tag = marker && tags[clean(marker[1]!)];
    if (tag) {
      const stat = translate(line.slice(0, marker!.index));

      // Do not label unknown text as an implicit (the canonical parser skips implicit lines).
      return cyrillic.test(stat) ? line : stat + ' (' + tag + ')';
    }

    return translate(line);
  });

  return translated;
}
