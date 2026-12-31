import type { FarmRow, FarmVerdict, MetricRow, Stamp } from './metrics.ts';

import { gemDate } from '#features/gems/gem-prices.ts';
import { levelChecked } from '#features/level/level-100.ts';
import { farmRows, readDate } from './metrics.ts';
import { chanceChecked, craftPriced } from '#shared/data/price-dates.ts';
import { fetchedAt as uniquesFetched } from '#shared/data/uniques.json';

import anoints from '#features/anoints/data/anointments.json';
import socketPrices from '#features/sockets/data/socket-prices.json';
import strategies from '#features/farm/data/farm-strategies.json';
import tabletMods from '#features/tablets/data/tablet-mods.json';
import tabletOffers from '#features/tablets/data/tablet-offers.json';
import crafting from '#features/crafting/data/craft-sim.json';
import waystones from '#features/waystones/data/waystone-mods.json';
import campaign from '#features/campaign/data/campaign-rewards.json';
import dates from 'virtual:studio-data-dates';

const by = (label: string, value: string | undefined, auto = false): Stamp => ({ label, at: readDate(value), auto });

// Farm strategies are judged by a verdict, not by the age of their data.
export function farmMetrics(): FarmRow[] {
  return farmRows(strategies as { id: string, name: string, verdict?: FarmVerdict }[]);
}

// One row per menu section. A new section in the menu needs a row here.
export function metricRows(marketFetched: string | undefined, categories: string[], exchangeTo?: string): MetricRow[] {
  const market = by('Цены', marketFetched, true);
  const uniques = by('Цены', uniquesFetched, true);
  const row = (id: string, name: string, stamps: Stamp[], group = name, category?: string): MetricRow =>
    ({ id, name, group, category, stamps });

  return [
    row('uniques', 'Уникальные', [uniques]),
    row('magic', 'Базы под крафт', [by('Цены', craftPriced)]),
    row('jewels', 'Алмазные самоцветы', [by('Данные', dates.jewels)]),
    row('gems', 'Камни умений', [by('Цены', gemDate)]),
    row('tablets', 'Таблички', [by('Цены', tabletOffers.date), by('Сверка', tabletMods.updated)]),
    row('sockets', 'Лишние дырки', [by('Цены', socketPrices.checked)]),
    row('progression', 'Что скрыто на картах', [market], 'Уровни карт'),
    row('waystones', 'Путевые камни', [by('Сверка', waystones.checked)]),
    row('campaign', 'Награды кампании', [by('Сверка', campaign.checked)]),
    row('anoints', 'Смазка амулетов', [by('Данные', anoints.checked)]),
    row('crafting', 'Крафт', [by('Сверка', crafting.checked)]),
    row('level', 'Получить 100 лвл', [by('Сверка', levelChecked)]),
    row('chance', 'Сфера удачи', [uniques, by('Сверка', chanceChecked)], 'Экипировка'),
    row('kulemak', 'Кольцо Кулемака', [by('Данные', dates.kulemak)]),
    row('affinity', 'Алмаз суверена', [by('Данные', dates.affinities)]),
    ...categories.map((name) => row(`market-${name}`, name, [market, by('Биржа', exchangeTo, true)])),
  ];
}
