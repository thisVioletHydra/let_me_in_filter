import type { MetricRow, Stamp } from './metrics.ts';

import { readDate } from './metrics.ts';
import { chanceChecked, craftPriced } from '../data/price-dates.ts';
import socketPrices from '../data/socket-prices.json';
import strategies from '../data/farm-strategies.json';
import tabletMods from '../data/tablet-mods.json';
import tabletOffers from '../data/tablet-offers.json';
import { fetchedAt as uniquesFetched } from '../data/uniques.json';
import dates from 'virtual:studio-data-dates';

const by = (label: string, value: string | undefined, auto = false): Stamp => ({ label, at: readDate(value), auto });

// One row per menu section. A new section in the menu needs a row here.
export function metricRows(marketFetched: string | undefined, categories: string[]): MetricRow[] {
  const market = by('Цены', marketFetched, true);
  const uniques = by('Цены', uniquesFetched, true);
  const row = (id: string, name: string, stamps: Stamp[], group = name, category?: string): MetricRow =>
    ({ id, name, group, category, stamps });

  return [
    row('uniques', 'Уникальные', [uniques]),
    row('magic', 'Магические базы', [by('Цены', craftPriced)]),
    row('jewels', 'Diamond Jewels', [by('Данные', dates.jewels)]),
    row('tablets', 'Таблички', [by('Цены', tabletOffers.date), by('Сверка', tabletMods.updated)]),
    row('sockets', 'Лишние дырки', [by('Цены', socketPrices.checked)]),
    row('progression', 'Что скрыто на картах', [market], 'Уровни карт'),
    row('chance', 'Сфера удачи', [uniques, by('Сверка', chanceChecked)], 'Экипировка'),
    row('kulemak', 'Кольцо Кулемака', [by('Данные', dates.kulemak)]),
    row('affinity', 'Алмаз суверена', [by('Данные', dates.affinities)]),
    ...strategies.map((strategy) => row(`farm-${strategy.id}`, `Фарм: ${strategy.name}`,
      [by('Сверка', strategy.status?.checked)], 'Стратегии фарма', strategy.id)),
    ...categories.map((name) => row(`market-${name}`, name, [market])),
  ];
}
