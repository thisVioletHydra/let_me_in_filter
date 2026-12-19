import type { FilterDocument } from '../filter/core/studio.ts';

import { ref } from 'vue';

// Only the exact pairs in the 1.0 list participate in automatic selection.
export const chanceGuide = 'https://poe2tools.net/en/orb-of-chance/';
const targets = new Map([
  ['Heavy Belt', 'Headhunter'],
  ['Silver Charm', 'The Fall of the Axe'],
  ['Tribal Mask', 'The Vertex'],
  ['Intricate Crest Shield', 'Prism Guardian'],
  ['Bloodstone Amulet', 'Yoke of Suffering'],
  ['Jade Amulet', 'Defiance of Destiny'],
  ['Gargantuan Mana Flask', "Lavianga's Spirits"],
]);

export function chanceStatus(base: string, name: string): 'listed' | 'conflict' | 'unknown' {
  if (base === 'Utility Belt' && name === 'Mageblood')
    return 'conflict';

  return targets.get(base) === name ? 'listed' : 'unknown';
}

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

const skipped = ref(readSkipped() ?? recipes.map(({ base }) => base).filter((base) => !targets.has(base)));

export function selectedBases(): string[] {
  return recipes.map(({ base }) => base).filter((base) => !skipped.value.includes(base));
}

export function saveBases(selected: string[]): void {
  const next = recipes.map(({ base }) => base).filter((base) => !selected.includes(base));
  localStorage.setItem(key, JSON.stringify(next));
  skipped.value = next;
}

export function withChancePreset(draft: FilterDocument): FilterDocument {
  const hidden = skipped.value;
  if (!draft.rules.some(({ header }) => header === 'Show # Orb of Chance base'))
    return draft;

  const rules = draft.rules.filter(({ header }) => header !== marker);
  if (hidden.length) {
    const index = rules.findIndex(({ header }) => header === 'Show # Orb of Chance base');
    rules.splice(index, 0, {
      id: 0,
      enabled: true,
      header: marker,
      lines: ['Rarity == Normal', 'BaseType == ' + hidden.map((base) => '"' + base + '"').join(' ')],
    });
  }

  return { ...draft, rules };
}
