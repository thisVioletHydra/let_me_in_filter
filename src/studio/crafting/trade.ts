import type bases from '../../data/magic-bases.json';

export type CraftBase = typeof bases[number];
export type ClientLanguage = 'EN' | 'RU';
type TradeBase = Pick<CraftBase, 'base' | 'ru' | 'kind' | 'level' | 'stat' | 'min' | 'finishStat' | 'finishMin' | 'whitePrice' | 'blood'>;
type Stat = { id: string, value?: { min: number } };

export function supportsWhite(base: TradeBase) {
  return base.kind === 'wand' || base.whitePrice !== undefined;
}

function modifiers(base: TradeBase, normal: boolean, finished: boolean): Stat[] {
  if (finished === false && (normal || base.stat === '')) return [];

  if (finished && normal && base.kind === 'wand') return [{ id: 'explicit.stat_2083919829' }];

  const result: Stat[] = [];

  if (base.stat) {
    const min = normal && base.kind === 'boots' ? 30 : base.min;
    result.push({ id: 'explicit.stat_' + base.stat, value: { min } });
  }

  if (finished && base.finishStat && base.finishMin) {
    result.push({ id: 'explicit.stat_' + base.finishStat, value: { min: base.finishMin } });
  }

  if (finished && base.blood) result.push({ id: 'explicit.stat_' + base.blood });

  return result;
}

export function craftTrade(base: TradeBase, league: string, language: ClientLanguage, white: boolean, finished = false): string {
  const normal = white && supportsWhite(base);
  const filters = modifiers(base, normal, finished);
  const rarity = finished ? 'rare' : normal ? 'normal' : 'magic';
  const query = {
    type: language === 'EN' ? base.base : base.ru,
    status: { option: 'securable' },
    stats: [{ type: 'and', filters }],
    filters: {
      type_filters: { filters: { rarity: { option: rarity }, ilvl: { min: base.level } } },
      misc_filters: { filters: { corrupted: { option: 'false' }, mirrored: { option: 'false' } } },
    },
  };
  const host = language === 'EN' ? 'www' : 'ru';

  return 'https://' + host + '.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league)
    + '?q=' + encodeURIComponent(JSON.stringify({ query, sort: { price: 'asc' } }));
}
