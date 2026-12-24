import type { FilterDocument } from '../filter/core/studio.ts';

import { ref } from 'vue';
import { chanceStatus } from './chance-evidence.ts';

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

// Bases without a market listing stay hidden until the visitor decides otherwise.
const defaultSkipped = recipes.filter(({ base, names }) => !names.some((name) => chanceStatus(base, name) === 'listed')).map(({ base }) => base);
const saved = readSkipped();
let customised = saved !== undefined;
const skipped = ref(saved ?? defaultSkipped);

export function selectedBases(): string[] {
  return recipes.map(({ base }) => base).filter((base) => !skipped.value.includes(base));
}

export function saveBases(selected: string[]): void {
  const next = recipes.map(({ base }) => base).filter((base) => !selected.includes(base));
  localStorage.setItem(key, JSON.stringify(next));
  customised = true;
  skipped.value = next;
}

// `shared` ignores this browser's choice: the result is meant for other players.
export function withChancePreset(draft: FilterDocument, shared = false): FilterDocument {
  const hidden = shared ? defaultSkipped : skipped.value;
  if (!draft.rules.some(({ header }) => header === 'Show # Orb of Chance base'))
    return draft;

  const rules = draft.rules.filter(({ header }) => header !== marker);
  if (hidden.length) {
    // Explicit user exclusions take precedence over default white crafting highlights.
    const index = rules.findIndex(({ header }) => header === 'Show # Orb of Chance base'
      || (!shared && customised && header === 'Show # White craft bases'));
    rules.splice(index, 0, {
      id: 0,
      enabled: true,
      header: marker,
      lines: ['Rarity == Normal', 'BaseType == ' + hidden.map((base) => '"' + base + '"').join(' ')],
    });
  }

  return { ...draft, rules };
}
