// Проверка цепочки крафта. Своих правил здесь нет: шаги проходит движок эмулятора
// (src/features/crafting/sim) много раз с разными бросками.
import type { CraftData, Goal, Item, Random } from '#features/crafting/sim/index.ts';

import { applyStep, choose, contractFor, familiesOverlap, familyAuditRows, guaranteedEffect, isAlloy, maxQuality, presetItem, reveal, verifiedEffect } from '#features/crafting/sim/index.ts';

export type Step = { use: string; omens?: string[]; until?: string; target?: Goal };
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
      const result = applyStep(data, item, step, random);
      if (!result.ok) return { item, failed: result.message, used };

      used.push(...result.used);
      item = result.item;
    }

    if (step.until !== 'quality' || item.quality >= maxQuality(item)) break;
  }

  return { item, used };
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

    // Not simulated is not the same as impossible in game. No dice or currency spent.
    const contract = contractFor(step.use);
    if (contract?.status === 'reference') {
      stopped = true;

      return { use: step.use, verdict: 'unsupported', reasons: contract.effects.map(text => text.ru) };
    }

    // A matching legacy effect can be explored manually, but an automated route
    // must never claim it works if its exact family/class identity wasn't verified.
    const essence = data.essences.find(entry => entry.name === step.use);
    const effect = essence && guaranteedEffect(essence, base.cls);
    const hasAudit = familyAuditRows(step.use).length > 0;
    if (effect && hasAudit && !verifiedEffect(step.use, effect, base.cls)) {
      stopped = true;

      return { use: step.use, verdict: 'unsupported', reasons: ['Семейство свойства для этого класса не подтверждено в данных патча. Не используйте расчёт как рабочий рецепт.'] };
    }

    const reasons = new Set<string>();
    if (effect && !isAlloy(step.use) && items.some(({ item }) => item.mods.some(mod => familiesOverlap(mod, effect))))
      reasons.add('Обычная эссенция пересекается с существующей семьёй. Старая модель замены не подтверждена в игре; статус симуляции не является гарантией рецепта.');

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
