import type { Rule } from '#filter/core/studio.ts';

import { command, tags } from '#filter/core/studio.ts';

const header = 'Show # Extra socket';

// Russian names of the item classes the «Extra socket» rules list.
const classNames: Record<string, string> = {
  'Helmets': 'Шлемы',
  'Body Armours': 'Нательные доспехи',
  'Gloves': 'Перчатки',
  'Boots': 'Ботинки',
  'Tower Shields': 'Башенные щиты',
  'Crest Shields': 'Гербовые щиты',
  'Targes': 'Тарчи',
  'Bucklers': 'Баклеры',
  'Foci': 'Фокусы',
  'Wands': 'Жезлы',
  'Sceptres': 'Скипетры',
  'Staves': 'Посохи',
  'Quarterstaves': 'Боевые посохи',
  'One Hand Maces': 'Одноручные булавы',
  'Two Hand Maces': 'Двуручные булавы',
  'One Hand Swords': 'Одноручные мечи',
  'Two Hand Swords': 'Двуручные мечи',
  'Daggers': 'Кинжалы',
  'Spears': 'Копья',
  'Bows': 'Луки',
  'Crossbows': 'Самострелы',
  'Talismans': 'Талисманы',
};

function minimum(rule: Rule): number {
  return Number(command(rule, 'Sockets').replace(/\D/gu, ''));
}

// Everything on the page is read from the filter rules themselves, so it cannot drift from what the game shows.
export function extraSockets(rules: Rule[]) {
  const own = rules.filter((rule) => rule.header.startsWith(header));
  // SSS rules that name classes are the over-the-limit ones, rules that name bases are ranked by price.
  const jackpot = own.filter((rule) => rule.header === `${header} | SSS` && tags(rule, 'Class').length > 0);
  const priced = (tier: string) => own.find((rule) => rule.header === `${header} | ${tier}` && tags(rule, 'BaseType').length > 0);

  // One row per socket limit. A jackpot is one socket above what a drop can have.
  const limits = jackpot.map((rule) => ({
    orb: minimum(rule) - 2,
    drop: minimum(rule) - 1,
    vaal: minimum(rule),
    classes: tags(rule, 'Class').map((name) => ({ name, ru: classNames[name] ?? name })),
  }));

  return {
    limits,
    jackpot: jackpot[0],
    tiers: { SSS: priced('SSS'), SS: priced('SS'), S: priced('S') },
    extra: own.find((rule) => rule.header === header),
    level: Number(command(priced('S') ?? { header: '', lines: [] } as unknown as Rule, 'ItemLevel').replace(/\D/gu, '')),
  };
}

// A ready trade search for one base. The trade site has no «normal or magic» option, so each rarity gets its own link.
export function socketTrade(base: string, rarity: 'normal' | 'magic', sockets: number, level: number, league: string): string {
  const query = {
    type: base,
    status: { option: 'securable' },
    stats: [{ type: 'and', filters: [] }],
    filters: {
      type_filters: { filters: { rarity: { option: rarity }, ilvl: { min: level } } },
      equipment_filters: { filters: { rune_sockets: { min: sockets } } },
      misc_filters: { filters: { corrupted: { option: 'false' }, mirrored: { option: 'false' } } },
    },
  };

  return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
