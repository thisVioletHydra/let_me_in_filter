// Проверка цепочки крафта. Своих правил здесь нет: шаги проходит движок эмулятора
// (src/features/crafting/sim) много раз с разными бросками.
import type { CraftData, Item, Random } from '#features/crafting/sim/index.ts';

import { apply, choose, forgeItems, maxQuality, presetItem, reveal, vialClasses } from '#features/crafting/sim/index.ts';

export type Step = { use: string; omens?: string[]; until?: string };
export type Verdict = 'ok' | 'sometimes' | 'impossible' | 'unsupported' | 'skipped';
type Checked = { use: string; verdict: Verdict; reasons: string[] };

const RUNS = 400;
const UNSUPPORTED = 'В мастерской это пока не работает.';

function seeded(seed: number): Random {
  let state = seed;

  return () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
}

type Outcome = { item: Item; failed?: string; used: string[] };

function run(data: CraftData, source: Item, step: Step, random: Random): Outcome {
  const omens = step.omens ?? [];
  let item = source;
  const used: string[] = [];

  // «until: quality» повторяет валюту, пока качество не дойдёт до потолка.
  for (let tries = 0; tries < 30; tries++) {
    if (step.use === 'reveal') {
      const shown = reveal(data, item, omens, random);
      if (!shown.ok) return { item, failed: shown.message, used };

      used.push(...shown.used);
      item = choose(shown.item, Math.floor(random() * 3));
      // Вариантов бывает меньше трёх.
      if (item.mods.some((mod) => mod.hidden)) item = choose(shown.item, 0);
    } else {
      const result = strike(data, item, step.use, omens, random);
      if (!result.ok) return { item, failed: result.message, used };

      used.push(...result.used);
      item = result.item;
    }

    if (step.until !== 'quality' || item.quality >= maxQuality(item)) break;
  }

  return { item, used };
}

// Irons, hides, golds and Bloodvials are used on a modifier: any of those that take them may be clicked.
function strike(data: CraftData, item: Item, use: string, omens: string[], random: Random) {
  let result = apply(data, item, use, omens, random);
  if (result.ok || (forgeItems[use] === undefined && vialClasses[use] === undefined)) return result;

  const order = item.mods.map((_, index) => ({ index, at: random() })).sort((a, b) => a.at - b.at);

  for (const { index } of order) {
    result = apply(data, item, use, omens, random, index);
    if (result.ok) break;
  }

  return result;
}

export function findBase(data: CraftData, name: string) {
  const wanted = name.trim().toLowerCase();
  const found = data.bases.find((base) => base.name.toLowerCase() === wanted || base.ru?.toLowerCase() === wanted);
  if (found) return found;

  const near = data.bases.filter((base) => base.name.toLowerCase().includes(wanted) || wanted.includes(base.cls.toLowerCase())).slice(0, 15);

  throw new Error(`Базы «${name}» нет. ${near.length ? `Похожие: ${near.map((base) => base.name).join(', ')}.` : 'Имя базы пиши как в игре, по-английски.'}`);
}

export function checkCraft(data: CraftData, baseName: string, level: number, steps: Step[], magicMod?: string, magicSuffix?: string): Checked[] {
  const base = findBase(data, baseName);
  let items: { item: Item; random: Random }[] = Array.from({ length: RUNS }, (_, index) => ({ item: presetItem(data, base, { level, magicMod, magicSuffix }), random: seeded((index + 1) * 7919) }));
  let stopped = false;

  return steps.map((step) => {
    if (stopped) return { use: step.use, verdict: 'skipped', reasons: ['Не проверялось: цепочка оборвалась раньше.'] };

    const reasons = new Set<string>();
    const used = new Set<string>();
    const passed: typeof items = [];

    for (const { item, random } of items) {
      const outcome = run(data, item, step, random);
      outcome.used.forEach((omen) => used.add(omen));
      if (outcome.failed === undefined) passed.push({ item: outcome.item, random });
      else reasons.add(outcome.failed);
    }

    if (reasons.has(UNSUPPORTED)) {
      stopped = true;

      return { use: step.use, verdict: 'unsupported', reasons: ['Эмулятор не знает такой предмет. Проверь название через find_item: либо оно выдумано, либо правило ещё не записано.'] };
    }

    let verdict: Verdict = passed.length === 0 ? 'impossible' : passed.length < items.length ? 'sometimes' : 'ok';
    if (step.use === 'reveal' && items.some(({ item }) => item.mods.some(mod => mod.hidden && mod.markReplacement))) {
      reasons.add('Раскрытие Mark of the Abyssal Lord приблизительное: обычный пул кости, точный порог тира и шансы неизвестны.');
      if (verdict === 'ok') verdict = 'sometimes';
    }

    const idle = passed.length ? (step.omens ?? []).filter((omen) => !used.has(omen)) : [];
    if (idle.length) {
      reasons.add(`Омен не сработал на этом шаге (или эмулятор его не знает): ${idle.join(', ')}.`);
      if (verdict === 'ok') verdict = 'sometimes';
    }

    if (passed.length === 0) stopped = true;
    else items = passed;

    return { use: step.use, verdict, reasons: [...reasons] };
  });
}
