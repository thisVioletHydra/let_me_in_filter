// MCP-сервер (stdio) с правилами крафта PoE 2. В сеть не ходит: всё из src/features/crafting/data.
import type { CraftData } from '#features/crafting/sim/index.ts';
import type { Step, Verdict } from './check.ts';

import { fits } from '#features/crafting/sim/index.ts';
import { serve } from '../mcp-stdio.ts';
import { checkCraft, findBase } from './check.ts';

import fsPromises from 'node:fs/promises';

type Rule = { id: string; status: string; text: string; sources: string[] };
type Info = { stats: string[] };

// Читаем на каждый вызов: после патча и правок перезапуск не нужен.
const read = async <T>(file: string): Promise<T> => JSON.parse(await fsPromises.readFile(new URL(`../../src/features/crafting/data/${file}`, import.meta.url), 'utf8')) as T;

const MARKS: Record<Verdict, string> = { ok: 'можно', sometimes: 'не всегда', impossible: 'НЕЛЬЗЯ', unsupported: 'НЕИЗВЕСТНО', skipped: 'пропущен' };

const text = { type: 'string' };
const TOOLS = [
  { name: 'craft_rules', description: 'Правила крафта Path of Exile 2: что можно и нельзя, со статусом проверки и источником. Прочитай целиком перед тем, как писать любой рецепт. query фильтрует по слову.', inputSchema: { type: 'object', properties: { query: text } } },
  {
    name: 'check_craft',
    description: 'Проверяет рецепт по шагам: какой шаг невозможен и почему. Вызывай для каждого рецепта, прежде чем отдать его человеку. base по-английски (Breach Ring), use это имя валюты, эссенции, кости или руны по-английски, либо reveal. until: "quality" повторяет шаг до максимума качества.',
    inputSchema: {
      type: 'object',
      properties: { base: text, level: { type: 'number', description: 'Уровень предмета' }, magicMod: { type: 'string', description: 'Для старта с магической базы укажи точный английский текст одного обычного свойства из find_mods.' }, magicSuffix: { type: 'string', description: 'Необязательный второй обычный суффикс купленной магической базы при magicMod-префиксе, точный текст find_mods.' }, steps: { type: 'array', items: { type: 'object', properties: { use: text, omens: { type: 'array', items: text }, until: text, target: { type: 'object', description: 'Для направленной метки: точный шаблон требуемого свойства.', properties: { mod: text, name: text, min: { type: 'number' }, affix: { type: 'string', enum: ['p', 's'] } }, required: ['mod', 'name'] } }, required: ['use'] } } },
      required: ['base', 'level', 'steps'],
    },
  },
  { name: 'find_mods', description: 'Какие свойства могут выпасть на базе при данном уровне предмета и что дают эссенции. query ищет по тексту свойства (по-английски или по-русски).', inputSchema: { type: 'object', properties: { base: text, level: { type: 'number' }, query: text }, required: ['base', 'level'] } },
  { name: 'find_item', description: 'Что делает валюта, эссенция, омен, кость, катализатор или руна: текст предмета из игры. query это часть английского названия или описания.', inputSchema: { type: 'object', properties: { query: text }, required: ['query'] } },
];

async function call(name: string, args: Record<string, unknown>): Promise<string> {
  const query = String(args.query ?? '').trim().toLowerCase();

  if (name === 'craft_rules') {
    const { patch, checked, rules } = await read<{ patch: string; checked: string; rules: Rule[] }>('craft-rules.json');
    const found = rules.filter((rule) => query === '' || `${rule.id} ${rule.text}`.toLowerCase().includes(query));

    return `PoE 2, патч ${patch}, сверено ${checked}.\n\n${found.map((rule) => `- [${rule.status}] ${rule.text} (${rule.sources.join(', ') || 'источника нет'})`).join('\n') || 'Правила по этому слову не записаны. Не додумывай: скажи, что не знаешь.'}`;
  }

  if (name === 'find_item') {
    if (query === '') throw new Error('Нужен query.');

    const items = Object.entries(await read<Record<string, Info>>('../../../shared/data/item-descriptions.en.json'));
    const byName = items.filter(([item]) => item.toLowerCase().includes(query));
    const found = byName.length ? byName : items.filter(([, info]) => info.stats.join(' ').toLowerCase().includes(query));

    return found.slice(0, 20).map(([item, info]) => `## ${item}\n${info.stats.join('\n')}`).join('\n\n') + (found.length > 20 ? `\n\nЕщё ${found.length - 20}, уточни запрос.` : '') || 'Такого предмета в данных нет.';
  }

  const data = await read<CraftData>('craft-sim.json');
  const level = Number(args.level);
  if (!Number.isInteger(level) || level < 1 || level > 100) throw new Error('level: уровень предмета от 1 до 100.');

  if (name === 'check_craft') {
    const steps = args.steps;
    if (!Array.isArray(steps) || !steps.every((step) => typeof step?.use === 'string')) throw new Error('steps: список объектов { use, omens?, until? }.');

    const checked = checkCraft(data, String(args.base), level, steps as Step[], typeof args.magicMod === 'string' ? args.magicMod : undefined, typeof args.magicSuffix === 'string' ? args.magicSuffix : undefined);
    const bad = checked.some((step) => step.verdict === 'impossible' || step.verdict === 'unsupported');
    const lines = checked.map((step, index) => `${index + 1}. ${step.use}: ${MARKS[step.verdict]}${step.reasons.length ? `. ${step.reasons.join(' ')}` : ''}`);

    return `${bad ? 'Рецепт НЕ проходит.' : 'Все шаги выполнимы.'}\n${lines.join('\n')}\n\nЭто проверка правил, а не шанс получить нужное свойство: веса свойств игра не публикует. «Не всегда» значит, что при части бросков шаг не применить. Данные ${data.checked}.`;
  }

  const base = findBase(data, String(args.base));
  const matches = (...lines: (string | undefined)[]) => query === '' || lines.some((line) => line?.toLowerCase().includes(query));
  const mods = data.mods.filter((mod) => mod.level <= level && (mod.spawn.find(([tag]) => base.tags.includes(tag))?.[1] ?? 0) > 0 && matches(mod.text, mod.ru));
  // Из одной группы на предмет встаёт одно свойство: показываем старший доступный тир.
  const best = new Map<string, (typeof mods)[number]>();

  for (const mod of mods) {
    const key = `${mod.abyss ? 'a' : ''}${mod.affix}|${mod.group}|${mod.text.replace(/[\d().—–-]+/gu, '#')}`;
    if ((best.get(key)?.level ?? -1) < mod.level) best.set(key, mod);
  }

  const list = (affix: 'p' | 's') => [...best.values()].filter((mod) => mod.affix === affix).map((mod) => `- ${mod.text} (с ${mod.level} ур.${mod.abyss ? ', только Бездна' : ''}; группа ${mod.group})`).join('\n') || '- нет';
  const essences = data.essences.flatMap((essence) => essence.effects.filter((effect) => fits(effect.on, base.cls) && matches(effect.text, effect.ru, essence.name)).map((effect) => `- ${essence.name}: ${effect.text}`));

  return `${base.name} (${base.cls}), уровень ${level}. Старший доступный тир каждого свойства.\n\nПрефиксы:\n${list('p')}\n\nСуффиксы:\n${list('s')}\n\nЭссенции и сплавы:\n${essences.join('\n') || '- нет'}`;
}

await serve({
  name: 'poe-craft',
  instructions: 'Правила крафта PoE 2. Не пиши крафт по памяти: сначала craft_rules, названия и эффекты бери из find_item и find_mods, готовый рецепт прогони через check_craft.',
  tools: TOOLS,
  call,
});
