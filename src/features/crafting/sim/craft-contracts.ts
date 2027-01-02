// The graph is a serializable projection of executable operation contracts, not a second rulebook.
import type { CraftData } from './data.ts';
import type { Item } from './item.ts';

import { affixLimit, blockedCurrency, pool, side, familiesOverlap, modGroups, craftedLimit, room, modText } from './item.ts';
import { familyAudit, familyAuditRows, guaranteedEffect, isAlloy, verifiedEffect } from './guaranteed-families.ts';
import { boneRefusal } from './bones.ts';
import { legacyInventory, referenceSources } from './craft-contract-legacy.ts';
import { currencyReference } from './reference.ts';
import { omenGroups } from './omens.ts';

type Text = { ru: string, en: string };
const t = (ru: string, en: string): Text => ({ ru, en });
export type CraftContract = {
  id: string,
  family: string,
  status: 'guarded' | 'legacy' | 'reference',
  patch: string,
  sources: readonly string[],
  requires: readonly Text[],
  effects: readonly Text[],
  limitations: readonly Text[],
  omens: readonly string[],
};
type Guard = (data: CraftData, item: Item, omens: readonly string[]) => Text | undefined;
const rows = new Map<string, CraftContract>();
const checks = new Map<string, Guard>();
const floors = new Map<string, number>();
const op = new Map<string, string>();
const patch = '1.0.1';
const open = t('Предмет можно изменять; нет нераскрытой замены Знака.', 'Item is modifiable and has no pending Mark replacement.');
const uncertain = t('Шансы исходов не подтверждены этой проверкой.', 'Eligibility does not verify outcome probabilities.');
const legacy = t('Операция ещё не переведена на общий контракт.', 'Not migrated to shared eligibility.');
const slots = t('Нет подходящего свойства. Предмет не изменён.', 'No eligible modifier. Item unchanged.');
const rare = t('Нужен редкий предмет.', 'Requires a rare item.');
const magic = t('Нужен магический предмет.', 'Requires a magic item.');
const white = t('Нужен обычный (белый) предмет.', 'Requires a normal item.');
const both = t('Нужен обычный или магический предмет.', 'Requires a normal or magic item.');
const rarity = (item: Item, reason: Text) => reason === rare ? item.rarity === 'rare' : reason === magic ? item.rarity === 'magic' : reason === white ? item.rarity === 'normal' : ['normal', 'magic'].includes(item.rarity);
const src = (id: string) => 'https://poe2db.tw/us/' + id.replaceAll("'", '').replaceAll(' ', '_');
const omensFor = (group: string) => omenGroups.find(g => g.name === group)?.list.map(v => v.name) ?? [];
function register(row: CraftContract, guard?: Guard) {
  if (rows.has(row.id)) throw new Error('Duplicate craft contract: ' + row.id);

  rows.set(row.id, row);
  if (guard) checks.set(row.id, guard);
}
const families = [
  ['Orb of Transmutation', white, t('Превращает в магический и добавляет свойство.', 'Upgrades to magic and adds a modifier.'), '', 44, 70],
  ['Orb of Augmentation', magic, t('Добавляет свойство на свободную сторону.', 'Adds a modifier to an available side.'), '', 44, 70],
  ['Regal Orb', magic, t('Превращает в редкий и добавляет свойство.', 'Upgrades to rare and adds a modifier.'), '', 35, 50],
  ['Exalted Orb', rare, t('Добавляет свойство. Омен может ограничить сторону.', 'Adds a modifier; an omen can restrict its side.'), 'Exalted', 35, 50],
  ['Chaos Orb', rare, t('Снимает незакреплённое свойство и добавляет новое.', 'Removes an unfractured modifier and adds one.'), 'Chaos', 35, 50],
  ['Orb of Alchemy', both, t('Создаёт редкий предмет с четырьмя свойствами.', 'Creates a rare item with four modifiers.'), '', 0, 0],
  ['Orb of Annulment', undefined, t('Снимает одно подходящее незакреплённое свойство.', 'Removes one eligible unfractured modifier.'), 'Annulment', 0, 0],
  ['Fracturing Orb', rare, t('Закрепляет одно из минимум четырёх неочернённых свойств.', 'Fractures one of at least four non-desecrated modifiers.'), '', 0, 0],
] as const;
export const contractMinimum = (id: string) => floors.get(id) ?? 0;
export const contractOperation = (id: string) => op.get(id) ?? id;

for (const [family, required, effect, omenGroup, greater, perfect] of families) {
  for (const [prefix, floor] of (greater ? [['', 0], ['Greater ', greater], ['Perfect ', perfect]] : [['', 0]]) as [string, number][]) {
    const id = prefix + family;
    op.set(id, family);
    floors.set(id, floor);
    const level = t('Нужен предмет уровня ' + floor + ' или выше.', 'Requires item level ' + floor + ' or higher.');
    const needs = [...(required ? [required] : []), ...(floor ? [level] : []), open];
    if (family === 'Fracturing Orb') needs.push(t('Без раскола; минимум четыре неочернённых свойства.', 'Unfractured; at least four non-desecrated modifiers.'));
    register({ id, family, status: 'guarded', patch, sources: [src(id), src('Stackable Currency'), ...(floor ? [src('Minimum Modifier Level')] : []), ...(family === 'Fracturing Orb' ? ['https://pathofexile2.com/community/post/683/comment/1831', src('Fractured Modifiers')] : []), ...(omenGroup ? [src('Omen')] : [])], requires: needs, effects: [effect], limitations: [uncertain, ...(family === 'Chaos Orb' || family === 'Orb of Alchemy' ? [t('Допустимость не гарантирует успех: при исчерпанном пуле после случайного выбора действие отменяется без расхода.', 'Eligibility does not guarantee success: if a random choice exhausts the remaining pool, the action rolls back without spending.')] : [])], omens: omensFor(omenGroup) }, (data, item, omens) => {
      if (floor > item.level) return level;

      if (family === 'Fracturing Orb' && blockedCurrency(item, id)) return blockedCurrency(item, id);

      if (required && !rarity(item, required)) return required;

      if (family === 'Fracturing Orb') {
        const n = item.mods.filter(m => !m.desecrated).length;

        return n < 4 ? t('Нужно минимум 4 раскалываемых свойства, сейчас ' + n + '. Desecrated (даже скрытые) не считаются.', 'Requires four non-desecrated modifiers; currently ' + n + '.') : undefined;
      }

      if (family === 'Chaos Orb' || family === 'Orb of Annulment') {
        const chaos = family === 'Chaos Orb';
        const forced = side([...omens], chaos ? 'Erasure' : 'Annulment', []);
        const options = item.mods.filter(m => !m.fractured && (!forced || m.affix === forced) && (chaos || !omens.includes('Omen of Light') || m.desecrated));
        if (options.length === 0) return t('Нечего снимать.', 'No eligible modifier to remove.');

        const removable = chaos && omens.includes('Omen of Whittling') ? [options.sort((a,b) => a.level-b.level)[0]!] : options;

        return chaos && !removable.some(m => pool(data, { ...item, mods: item.mods.filter(x => x !== m) }, undefined, floor).length) ? slots : undefined;
      }

      const after: Item = family === 'Regal Orb' || family === 'Orb of Alchemy' ? { ...item, rarity: 'rare', mods: family === 'Orb of Alchemy' ? item.mods.filter(m => m.fractured) : item.mods } : family === 'Orb of Transmutation' ? { ...item, rarity: 'magic' } : item;
      const candidates = pool(data, after, undefined, floor);
      if (family === 'Orb of Alchemy') {
        const cap = (a: 'p'|'s') => Math.min(affixLimit(after, a) - after.mods.filter(m => m.affix === a).length, new Set(candidates.filter(m => m.affix === a).map(m => m.group)).size);

        return after.mods.length + Math.min(cap('p') + cap('s'), new Set(candidates.map(m => m.group)).size) < 4 ? slots : undefined;
      }

      const forced = family === 'Exalted Orb' ? side([...omens], 'Exaltation', []) : undefined;

      return candidates.some(m => !forced || m.affix === forced) ? undefined : family === 'Orb of Augmentation' || family === 'Exalted Orb' ? t('Свободного места для такого свойства нет.', 'No eligible modifier on the requested side.') : slots;
    });
  }
}

for (const age of ['Gnawed', 'Preserved', 'Ancient']) {
  for (const kind of ['Jawbone', 'Rib', 'Collarbone']) {
    const id = age + ' ' + kind;
    const needs = [rare, open, t('Подходящий класс; нет очернённого свойства; доступен пул раскрытия.', 'Matching item class; no desecrated modifier; reveal pool available.')];
    if (age !== 'Preserved') needs.push(age === 'Gnawed' ? t('Уровень предмета ≤64.', 'Item level ≤64.') : t('Уровень предмета ≥40.', 'Item level ≥40.'));
    register({ id, family: 'bone', status:'guarded', patch, sources: [src(id), src('Abyss'), src('Desecrated Modifiers'), src('Mark of the Abyssal Lord')], requires:needs, effects:[t('Создаёт скрытое свойство для последующего раскрытия.', 'Creates a hidden modifier to reveal in a separate step.')], limitations:[uncertain, t('Неизвестные сочетания Знака с оменами отклоняются.', 'Unsupported Mark/omen combinations are rejected.')], omens: omensFor('Abyss') }, (data,item,omens) => {
      const reason = boneRefusal(item,id,omens,data);

      return reason ? t(reason, 'This bone cannot be used on this item with the selected omens.') : undefined;
    });
  }
}

for (const [family,names] of Object.entries(legacyInventory))
  for (const id of names) if (!rows.has(id)) {
    const audited = familyAuditRows(id);
    const covered = audited.filter(row => row.status === 'verified').length;
    const alloy = isAlloy(id);
    const effects = audited.map(row => {
      const groups = [...new Set(Object.values(row.classes).flatMap(options => options.map(option => option.groups.join(' + '))))].join(' / ');

      return t(row.on + ': ' + (groups || 'не подтверждено'), row.on + ': ' + (groups || 'unverified'));
    });
    const limitations = [...alloy ? [legacy, uncertain, t('Проверяется конфликт семейств до списания; остальные условия не сертифицированы этой сверкой.', 'Family conflicts are checked before spending; the audit does not certify all other conditions.')] : [legacy, ...audited.length ? [t('Поведение обычной эссенции при уже существующей семье не подтверждено; симуляция сохранена как наследуемая модель, не как гарантированный маршрут.', 'Ordinary essence behavior when its family is already present is unverified; the legacy model is not a guaranteed route.')] : []], ...audited.length ? [t('Сверено эффектов: ' + covered + '/' + audited.length + '. Семьи не подтверждают всю последовательность крафта.', 'Cross-checked effects: ' + covered + '/' + audited.length + '. Family evidence does not validate the entire craft sequence.')] : []];
    register({ id, family, status: 'legacy', patch: audited.length ? familyAudit.patch : patch, sources: audited.length ? [src(id), ...familyAudit.sources.slice(0, 5)] : [], requires: alloy ? [rare] : [], effects, limitations, omens: [] });
  }

for (const [id, description] of Object.entries(currencyReference))
  register({ id,family:'reference',status:'reference',patch,sources:[referenceSources[id]!],requires:[],effects:[description],limitations:[t('Только справка.', 'Reference only.')],omens:[] });
export const craftContracts: readonly CraftContract[] = [...rows.values()];
export const contractFor = (id: string) => rows.get(id);
export function contractRefusal(data: CraftData, item: Item, id: string, omens: readonly string[] = []): Text | undefined {
  const row = rows.get(id);
  if (row?.status === 'reference') return t(id + ' не моделируется. ' + row.effects[0]!.ru, row.effects[0]!.en);

  const alloy = row?.family === 'alloy' ? data.essences.find(entry => entry.name === id) : undefined;
  if (alloy) {
    const effect = guaranteedEffect(alloy, item.base.cls);
    if (effect === undefined) return t('Для этого класса свойство сплава не подтверждено.', 'No verified alloy modifier for this item class.');

    if (item.destroyed) return t('Предмет уничтожен.', 'Item destroyed.');

    if (item.sanctified || item.mirrored || item.corrupted) return t('Этот предмет уже нельзя изменить.', 'This item can no longer be modified.');

    if (item.rarity !== 'rare') return rare;

    const conflict = item.mods.find(mod => familiesOverlap(mod, effect));
    if (conflict) {
      const label = modText(item, conflict);

      return t('На предмете уже есть ' + label + (conflict.fractured ? ' (расколото).' : '.') + ' ' + id + ' не может добавить второе свойство этой группы (' + modGroups(effect).filter(group => modGroups(conflict).includes(group)).join(', ') + ').', 'The item already has ' + label + (conflict.fractured ? ' (fractured).' : '.') + ' ' + id + ' cannot duplicate its modifier group (' + modGroups(effect).filter(group => modGroups(conflict).includes(group)).join(', ') + ').');
    }

    if (item.mods.filter(mod => mod.crafted).length >= craftedLimit(item)) return t('Достигнут лимит ремесленных свойств предмета.', 'Crafted modifier limit reached.');

    const forced = side([...omens], 'Crystallisation', []);
    const needed = effect.affix && !room(item, effect.affix) ? effect.affix : undefined;
    if (forced && needed && forced !== needed) return t('С этим оменом для нового свойства не освободится место.', 'The chosen omen cannot free the required affix slot.');

    const half = forced ?? needed;
    if (!item.mods.some(mod => !mod.fractured && (half === undefined || mod.affix === half))) return t('Нечего заменить.', 'No eligible modifier to replace.');
  }

  const essence = row?.family === 'essence' ? data.essences.find(entry => entry.name === id) : undefined;
  const effect = essence && guaranteedEffect(essence, item.base.cls);
  const checked = effect && verifiedEffect(id, effect, item.base.cls) ? effect : undefined;
  if (essence && checked && item.mods.some(mod => (mod.fractured || modGroups(mod).length > 1) && familiesOverlap(mod, checked)))
    return t('Уже есть несовместимое свойство. Замена не подтверждена; действие не моделируется.', 'An incompatible modifier is already present. Replacement is unverified; action not simulated.');

  const guard = checks.get(id);
  if (guard === null || guard === undefined) return undefined;

  if (item.destroyed) return t('Предмета больше нет: выброси его и возьми новый.', 'This item was destroyed.');

  if (item.mods.some(m => m.hidden && m.markReplacement)) return t('Сначала раскрой свойство после Mark of the Abyssal Lord.', 'Reveal the pending Mark replacement first.');

  if (item.sanctified || item.mirrored || item.corrupted) return t('Этот предмет уже нельзя изменить.', 'This item can no longer be modified.');

  return guard(data,item,omens);
}
