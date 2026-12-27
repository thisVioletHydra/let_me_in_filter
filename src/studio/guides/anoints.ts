import data from '../../data/anointments.json' with { type: 'json' };

export type Passive = (typeof data.passives)[number];
export type Amulet = { name: string, ru: string, icon: string, base?: string, mods: string[], modsRu: string[] };
// Slots left to right; -1 is an empty one.
export type Mix = [number, number, number];

export const emotions = data.emotions;
export const passives = data.passives;
export const amulets: Amulet[] = data.amulets;
export const anointIcon = (file: string) => `${import.meta.env?.BASE_URL ?? '/'}anoint-icons/${file}`;

// The order matters: the same three emotions in other slots give another passive.
const recipes = new Map(passives.map((passive) => [passive.mix.join(), passive]));

export function instilled(mix: Mix): Passive | undefined {
  return recipes.get(mix.join());
}

// Sorted by the English stat text; a passive can be in several, and what fits none lands in «Прочее».
const rules: [string, RegExp][] = [
  ['Жизнь', /\bLife\b/iu],
  ['Мана', /\bMana\b/iu],
  ['Энергощит', /Energy Shield/iu],
  ['Броня и уклонение', /Armour|Evasion|Deflect|Block|Parr/iu],
  ['Сопротивления', /Resistance/iu],
  ['Атаки', /Attack|Melee|Projectile|Bow|Arrow|Quiver|Quarterstaf|Spear|Mace|Flail|Sword|Axe|Dagger|Claw|Unarmed|Strike|Slam|Accuracy/iu],
  ['Заклинания', /Spell|Cast Speed|Sigil|Archon|Infusion|Invocat|Remnant/iu],
  ['Стихии', /Fire|Cold|Lightning|Elemental|Ignit|Freez|Froz|Chill|Shock|Electrocut|Burning|Flammab|Exposure/iu],
  ['Физ. и хаос', /Physical|Chaos|Bleed|Poison|Wither|Impale|Ailment|Decay|Darkness/iu],
  ['Криты', /Critical/iu],
  ['Приспешники', /Minion|Companion|Totem|Offering|Command|Shade|Corpse/iu],
  ['Ауры и проклятия', /Aura|Herald|Banner|Curse|Mark|Presence|Warcr|Debuff|Buff/iu],
  ['Ловушки и гранаты', /Trap|Grenade|Hazard|Fissure|Fragment|Detonat|Plant/iu],
  ['Скорость', /Speed/iu],
  ['Оглушение', /Stun|Daze|\bPin|Immobilis|Heavy|Blind|Intimidat|Hinder/iu],
  ['Заряды и фласки', /Flask|Charm|Charge|Rage|Glory/iu],
  ['Атрибуты и дух', /Strength|Dexterity|Intelligence|Attribute|Spirit/iu],
];
const other = 'Прочее';
export const categories = [...rules.map(([name]) => name), other];
const tags = new Map(passives.map((passive) => {
  const fits = rules.filter(([, rule]) => passive.stats.some((stat) => rule.test(stat))).map(([name]) => name);

  return [passive, new Set(fits.length ? fits : [other])];
}));

export function inCategory(passive: Passive, category: string): boolean {
  return category === '' || tags.get(passive)!.has(category);
}

const haystacks = passives.map((passive) => [
  passive.name, passive.ru, ...passive.stats, ...passive.statsRu,
  ...passive.mix.flatMap((index) => [emotions[index].name, emotions[index].ru]),
].join('\n').toLowerCase().replaceAll('ё', 'е'));

// Every word of the query has to be somewhere in the name, the stats or the emotions.
export function findPassives(query: string): Passive[] {
  const words = query.toLowerCase().replaceAll('ё', 'е').split(/\s+/u).filter(Boolean);

  return words.length ? passives.filter((_, index) => words.every((word) => haystacks[index].includes(word))) : passives;
}
