import type { Base, CraftData } from './data.ts';
import type { GoalStep } from './goal.ts';
import type { Item } from './item.ts';

import { make, newItem, pool } from './item.ts';

type Step = GoalStep & { text: string, until?: string };
export type Preset = { id: string, title: string, base: string, level: number, magicMod?: string, source?: { label: string, url: string }, note?: string, steps: Step[] };

export function presetItem(data: CraftData, base: Base, preset: Pick<Preset, 'level' | 'magicMod'>): Item {
  const item = newItem(base, preset.level);
  if (preset.magicMod === undefined)
    return item;

  item.rarity = 'magic';
  const mod = pool(data, item).find(entry => entry.text === preset.magicMod);
  if (mod === undefined)
    throw new Error(`Invalid starting modifier for ${base.name}: ${preset.magicMod}`);

  item.mods.push(make(mod, Math.random));

  return item;
}

export const baseClasses: Record<string, string> = {
  'Ring': 'Кольца',
  'Amulet': 'Амулеты',
  'Belt': 'Пояса',
  'Body Armour': 'Нательные доспехи',
  'Helmet': 'Шлемы',
  'Gloves': 'Перчатки',
  'Boots': 'Сапоги',
  'Shield': 'Щиты',
  'Buckler': 'Баклеры',
  'Focus': 'Фокусы',
  'Quiver': 'Колчаны',
  'Wand': 'Жезлы',
  'Staff': 'Посохи',
  'Sceptre': 'Скипетры',
  'Bow': 'Луки',
  'Crossbow': 'Самострелы',
  'Spear': 'Копья',
  'Warstaff': 'Боевые посохи',
  'Talisman': 'Талисманы',
  'One Hand Mace': 'Одноручные булавы',
  'Two Hand Mace': 'Двуручные булавы',
  'One Hand Sword': 'Одноручные мечи',
  'Two Hand Sword': 'Двуручные мечи',
  'One Hand Axe': 'Одноручные топоры',
  'Two Hand Axe': 'Двуручные топоры',
  'Flail': 'Цепы',
  'Dagger': 'Кинжалы',
  'Claw': 'Когти',
};

export function groupPresets({ presets, bases, query }: { presets: Preset[], bases: Base[], query: string }): { cls: string, name: string, list: Preset[] }[] {
  const text = query.trim().toLowerCase();
  const found = presets.filter(entry => `${entry.title} ${entry.base}`.toLowerCase().includes(text));
  const groups = Map.groupBy(found, entry => bases.find(base => base.name === entry.base)!.cls);

  return [...groups].map(([cls, list]) => ({ cls, name: baseClasses[cls] ?? cls, list }));
}
