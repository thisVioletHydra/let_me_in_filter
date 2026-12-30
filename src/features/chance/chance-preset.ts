import type { FilterDocument } from '../../filter/core/studio.ts';

import { defineStore } from 'pinia';
import { ref } from 'vue';
import { pinia } from '../../shared/pinia.ts';
import { items as prices } from '../../shared/data/uniques.json';

export const recipes = [
  { base: 'Heavy Belt', names: ['Headhunter', 'Waistgate'] },
  { base: 'Utility Belt', names: ['Mageblood', "Cat O' Nine Tails"] },
  { base: 'Silver Charm', names: ['The Fall of the Axe'] },
  { base: 'Tribal Mask', names: ['The Vertex'] },
  { base: 'Leather Vest', names: ['The Wanderer', 'Bristleboar'] },
  { base: 'Gargantuan Mana Flask', names: ['Lavianga\'s Spirits'] },
  { base: 'Commander Sword', names: ['Benevolence'] },
  { base: 'Giant Maul', names: ['The Hammer of Faith'] },
  { base: 'Intricate Crest Shield', names: ['Prism Guardian'] },
  { base: 'Primed Quiver', names: ['Cadiro\'s Gambit'] },
  { base: 'Morning Star', names: ['Brutus\' Lead Sprinkler'] },
  { base: 'Bloodstone Amulet', names: ['Yoke of Suffering', 'The Anvil'] },
  { base: 'Jade Amulet', names: ['Defiance of Destiny', 'Surefooted Sigil'] },
  { base: 'Conqueror Plate', names: ['Kaom\'s Heart'] },
  { base: 'Plumed Cap', names: ['Alpha\'s Howl'] },
  { base: 'Stellar Amulet', names: ['Astramentis', "Hinekora's Will", "Hinekora's Sight", 'Fixation of Yix'] },
  { base: 'Gold Ring', names: ["Ventor's Gamble", 'Andvarius', 'Perandus Seal'] },
  { base: 'Sapphire Ring', names: ['Dream Fragments', 'Polcirkeln', 'Whisper of the Brotherhood'] },
  { base: 'Attuned Wand', names: ['Lifesprig'] },
  { base: 'Siphoning Wand', names: ["Adonia's Ego"] },
];

const key = 'loot-studio.chance.skip.v1';
const marker = 'Hide # Loot Studio chance preset';

function readSkipped(): string[] | undefined {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (Array.isArray(stored))
      return recipes.filter(({ base }) => stored.includes(base)).map(({ base }) => base);
  } catch {
    return undefined;
  }

  return undefined;
}

// Price in divines of the most expensive unique on the base, 0 when none is priced.
export function topPrice(base: string): number {
  const names = recipes.find((recipe) => recipe.base === base)?.names ?? [];

  return Math.max(0, ...prices.filter((item) => item.base === base && names.includes(item.name)).map((item) => item.price ?? 0));
}

export const expensiveBases = recipes.map(({ base }) => base).filter((base) => topPrice(base) >= 1);

// Cheap bases stay hidden until the visitor decides otherwise.
const defaultSkipped = recipes.map(({ base }) => base).filter((base) => !expensiveBases.includes(base));
const defineChancePreset = defineStore('chance-preset', () => {
  const saved = typeof localStorage === 'undefined' ? undefined : readSkipped();

  return { skipped: ref(saved ?? defaultSkipped), customised: ref(saved !== undefined) };
});

const useChancePresetStore = () => defineChancePreset(pinia);

export function selectedBases(): string[] {
  return recipes.map(({ base }) => base).filter((base) => !useChancePresetStore().skipped.includes(base));
}

export function saveBases(selected: string[]): void {
  const next = recipes.map(({ base }) => base).filter((base) => !selected.includes(base));
  localStorage.setItem(key, JSON.stringify(next));
  const store = useChancePresetStore();
  store.customised = true;
  store.skipped = next;
}

// `shared` ignores this browser's choice: the result is meant for other players.
export function withChancePreset(draft: FilterDocument, shared = false): FilterDocument {
  const hidden = shared ? defaultSkipped : useChancePresetStore().skipped;
  if (!draft.rules.some(({ header }) => header === 'Show # Orb of Chance base'))
    return draft;

  const rules = draft.rules.filter(({ header }) => header !== marker);
  if (hidden.length) {
    // Explicit user exclusions take precedence over default white crafting highlights.
    const index = rules.findIndex(({ header }) => header === 'Show # Orb of Chance base'
      || (!shared && useChancePresetStore().customised && header === 'Show # White craft bases'));
    rules.splice(index, 0, {
      id: 0,
      enabled: true,
      header: marker,
      lines: ['Rarity == Normal', 'BaseType == ' + hidden.map((base) => '"' + base + '"').join(' ')],
    });
  }

  return { ...draft, rules };
}
