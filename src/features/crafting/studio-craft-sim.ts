// `pnpm studio:craft-sim` rebuilds the emulator data: bases, modifier pools and augments from repoe-fork,
// essence and alloy effects from the committed item descriptions.
import { affixPoolSignature } from './sim/affix-identity.ts';

import descriptions from '#shared/data/item-descriptions.en.json';
import russian from '#shared/data/item-descriptions.ru.json';
import baseNames from '#shared/data/base-names.ru.json';
import fsPromises from 'node:fs/promises';

type RawMod = { name?: string, domain: string, generation_type: string, stats?: { id: string, max: number }[], required_level: number, groups: string[], text: string | null, implicit_tags: string[], spawn_weights: { tag: string, weight: number }[] };
type RawBase = { name: string, item_class: string, domain: string, release_state: string, tags: string[], implicits: string[], skills_granted?: string[], drop_level: number, visual_identity?: { dds_file: string }, properties?: RawProperties };
type RawProperties = { physical_damage_min?: number, physical_damage_max?: number, attack_time?: number, critical_strike_chance?: number, armour?: { max: number }, evasion?: { max: number }, energy_shield?: { max: number } };
type RawAugment = { type_id: string, categories: Record<string, { stat_text: string[] }> };

const source = async <T>(file: string): Promise<T> => {
  const response = await fetch(`https://repoe-fork.github.io/poe2/${file}`);
  if (!response.ok)
    throw new Error(`${file}: ${response.status}`);

  return await response.json() as T;
};
const plain = (text: string) => text.replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/gu, '$1');
const shape = (text: string) => plain(text).toLowerCase().replace(/[—–]/gu, '-').replace(/\s+/gu, ' ');

const classes = new Set(['Ring', 'Amulet', 'Belt', 'Body Armour', 'Helmet', 'Gloves', 'Boots', 'Shield', 'Buckler', 'Focus', 'Quiver', 'Wand', 'Staff', 'Sceptre', 'Bow', 'Crossbow', 'Spear', 'Warstaff', 'Talisman', 'One Hand Mace', 'Two Hand Mace', 'One Hand Sword', 'Two Hand Sword', 'One Hand Axe', 'Two Hand Axe', 'Flail', 'Dagger', 'Claw']);
const mods = await source<Record<string, RawMod>>('mods.json');
const rawBases = await source<Record<string, RawBase>>('base_items.json');
const rawAugments = await source<Record<string, RawAugment>>('augments.json');

// The Russian client's data carries the same ids, so every line has its translation.
const modsRu = await source<Record<string, RawMod>>('Russian/mods.min.json');
const augmentsRu = await source<Record<string, RawAugment>>('Russian/augments.min.json');
const ruText = new Map(Object.entries(mods).flatMap(([id, mod]) => mod.text && modsRu[id]?.text ? [[mod, plain(modsRu[id].text)] as const] : []));
const names = Object.fromEntries(Object.entries(baseNames.bases).map(([ru, en]) => [en, ru.charAt(0).toUpperCase() + ru.slice(1)]));
const seen = new Set<string>();
// Implicits without a text: the skill a base grants, and elemental damage built into a weapon.
const granted: [RegExp, string, string][] = [
  [/ShieldImplicitDisplayRaiseShield/u, 'Grants Skill: Raise Shield', 'Дарует умение: Поднять щит'],
  [/Parry/u, 'Grants Skill: Parry', 'Дарует умение: Парирование'],
  [/SpearImplicitDisplaySpearThrow/u, 'Grants Skill: Spear Throw', 'Дарует умение: Бросок копья'],
];
function implicitsOf(ids: string[]): { implicits: string[], implicitsRu: string[] } {
  const lines = ids.flatMap((id) => {
    const text = mods[id]?.text;
    if (text)
      return [{ en: plain(text), ru: plain(modsRu[id]?.text ?? text) }];

    const skill = granted.find(([pattern]) => pattern.test(id));

    return skill ? [{ en: skill[1], ru: skill[2] }] : [];
  });

  return { implicits: lines.map(line => line.en), implicitsRu: lines.map(line => line.ru) };
}
// The skill a base grants is a gem the game names among its items. A base that may come with one of
// several (some amulets, the Shrine Sceptre) keeps the whole list: an item gets one of them.
const gemsRu = await source<Record<string, { name: string }>>('Russian/base_items.min.json');
const gemIds = new Map(Object.keys(rawBases).map(id => [id.toLowerCase(), id]));
const skillKey = (base: { item_class: string, name: string, implicits: string[] }) => `${base.name}|${base.implicits.join()}`;
const skillsOf = new Map<string, Set<string>>();

for (const base of Object.values(rawBases).filter(entry => entry.release_state === 'released' && entry.domain === 'item' && entry.skills_granted)) {
  const key = skillKey(base);
  skillsOf.set(key, new Set([...skillsOf.get(key) ?? [], ...base.skills_granted!]));
}
function grantedBy(base: { item_class: string, name: string, implicits: string[] }, lines: { implicits: string[], implicitsRu: string[] }) {
  const skills = [...skillsOf.get(skillKey(base)) ?? []].flatMap((id) => {
    const gem = gemIds.get(id.toLowerCase());
    const name = gem === undefined ? undefined : rawBases[gem]!.name;

    return name && !name.startsWith('[') ? [{ en: name, ru: gemsRu[gem!]?.name ?? name }] : [];
  });
  if (skills.length === 0)
    return lines;

  const one = skills.length === 1 ? skills[0]! : { en: 'Random Skill', ru: 'случайное' };

  return { implicits: [`Grants Skill: ${one.en}`, ...lines.implicits], implicitsRu: [`Дарует умение: ${one.ru}`, ...lines.implicitsRu], ...skills.length > 1 ? { grants: skills } : {} };
}
function builtIn(ids: string[]) {
  const all = ids.flatMap(id => mods[id]?.text ? [] : mods[id]?.stats ?? []);
  const value = (pattern: RegExp) => all.find(stat => pattern.test(stat.id))?.max;
  const added = ['fire', 'cold', 'lightning', 'chaos'].flatMap((type) => {
    const max = value(new RegExp(`hidden_added_maximum_${type}_damage`, 'u'));

    return max ? [{ type, min: value(new RegExp(`hidden_added_minimum_${type}_damage`, 'u')) ?? 0, max }] : [];
  });
  const convert = ['fire', 'cold', 'lightning', 'chaos'].flatMap((type) => {
    const percent = value(new RegExp(`base_damage_is_${type}$`, 'u'));

    return percent ? [{ type, percent }] : [];
  });

  return { added: added.length ? added : undefined, convert: convert.length ? convert : undefined };
}
// Damage, speed and defences a base has before any property.
function statsOf(raw: RawProperties = {}) {
  return {
    damage: raw.physical_damage_max ? [raw.physical_damage_min ?? 0, raw.physical_damage_max] : undefined,
    time: raw.attack_time ?? undefined,
    crit: raw.critical_strike_chance ?? undefined,
    armour: raw.armour?.max,
    evasion: raw.evasion?.max,
    shield: raw.energy_shield?.max,
  };
}
// The game's own picture of a base, mirrored by repoe-fork; one file serves the bases that share it.
const pictures = new Map<string, string>();
function artOf(dds: string | undefined): string | undefined {
  if (dds === undefined)
    return undefined;

  const path = dds.replace(/\.dds$/u, '.webp');
  const file = path.replace('Art/2DItems/', '').replaceAll('/', '-');
  pictures.set(file, path);

  return file;
}
const bases = Object.values(rawBases)
  .map(base => ({ ...base, item_class: base.item_class === 'TowerShield' || base.item_class.endsWith('Shield') || base.item_class === 'Targe' ? 'Shield' : base.item_class }))
  .filter(base => base.release_state === 'released' && base.domain === 'item' && classes.has(base.item_class) && !base.name.startsWith('['))
  .filter((base) => {
    const key = `${base.name}|${base.implicits.join()}`;
    if (seen.has(key))
      return false;

    seen.add(key);

    return true;
  })
  .map(base => ({ name: base.name, stats: { ...statsOf(base.properties), ...builtIn(base.implicits) }, art: artOf(base.visual_identity?.dds_file), cls: base.item_class, level: base.drop_level, tags: base.tags, ru: names[base.name], ...grantedBy(base, implicitsOf(base.implicits)) }))
  .sort((a, b) => a.cls.localeCompare(b.cls) || a.level - b.level);

const baseTags = new Set(bases.flatMap(base => base.tags));
const pool = Object.values(mods)
  .filter(mod => (mod.domain === 'item' || mod.domain === 'desecrated') && (mod.generation_type === 'prefix' || mod.generation_type === 'suffix') && mod.text)
  // Only the tags some base can have decide, in the game's order; the first match wins.
  .map(mod => ({ mod, spawn: mod.spawn_weights.filter(entry => baseTags.has(entry.tag)).map(entry => [entry.tag, entry.weight] as const) }))
  .filter(({ spawn }) => spawn.some(([, weight]) => weight > 0))
  .map(({ mod, spawn }) => ({ affix: mod.generation_type === 'prefix' ? 'p' : 's', level: mod.required_level, group: mod.groups[0] ?? '', text: plain(mod.text!), ru: ruText.get(mod), tags: mod.implicit_tags, spawn, ...mod.domain === 'desecrated' ? { abyss: true } : {}, affixName: mod.name || undefined }));

// Modifiers only the Genesis Tree gives: the emulator never rolls them, but reads them on a pasted item.
const grown = Object.values(mods)
  .filter(mod => mod.domain === 'item' && (mod.generation_type === 'prefix' || mod.generation_type === 'suffix') && mod.text)
  .filter(mod => mod.spawn_weights.some(entry => entry.weight > 0 && entry.tag.startsWith('genesis_tree')) && !mod.spawn_weights.some(entry => entry.weight > 0 && baseTags.has(entry.tag)))
  .map(mod => ({ affix: mod.generation_type === 'prefix' ? 'p' : 's', level: mod.required_level, group: mod.groups[0] ?? '', text: plain(mod.text!), ru: ruText.get(mod), tags: mod.implicit_tags }));

// An essence writes its modifier as text; the same text among the mods tells prefix from suffix.
const known = new Map(Object.values(mods).filter(mod => mod.text && (mod.generation_type === 'prefix' || mod.generation_type === 'suffix')).map(mod => [shape(mod.text!), mod]));
const essences = Object.entries(descriptions as Record<string, { stats: string[] }>)
  .filter(([name]) => /Essence|Alloy$/u.test(name))
  .map(([name, info]) => ({
    name,
    upgrade: (info.stats[0] ?? '').startsWith('Upgrades'),
    fractured: (info.stats[0] ?? '').includes('Fractured'),
    effects: info.stats.slice(1).flatMap((line) => {
      const split = line.indexOf(':');
      if (split < 0)
        return [];

      const text = line.slice(split + 1).trim();
      const mod = known.get(shape(text));

      const translated = (russian as Record<string, { stats: string[] }>)[name]?.stats[info.stats.indexOf(line)];

      // PoE2DB Foci, Wands, Staves and Two Hand Axes list the hybrid as a fixed suffix.
      // The fallback text matcher alone misses multiline stat descriptions.
      const hybrid = name === 'Transcendent Alloy' ? { affix: 's' as const, group: line.startsWith('Martial Weapon:') ? 'Strength' : 'IncreasedCastSpeed' } : undefined;

      return [{ on: line.slice(0, split), text, ru: translated?.slice(translated.indexOf(':') + 1).trim(), affix: hybrid?.affix ?? (mod ? mod.generation_type === 'prefix' ? 'p' : 's' : null), group: hybrid?.group ?? mod?.groups[0] ?? name, tags: mod?.implicit_tags ?? [] }];
    }),
  }))
  .filter(essence => essence.effects.length);

const augments = Object.entries(rawAugments).filter(([, augment]) => augment.categories).flatMap(([id, augment]) => {
  const name = rawBases[id]?.name;

  return name && !name.startsWith('[') ? [{ name, kind: augment.type_id, art: artOf(rawBases[id]?.visual_identity?.dds_file), effects: Object.entries(augment.categories).map(([on, value]) => ({ on, text: (value.stat_text ?? []).map(plain).join('\n'), ru: augmentsRu[id]?.categories?.[on]?.stat_text?.map(plain).join('\n') })) }] : [];
});

// Bloodmarks: what a Bloodvial writes in place of a suffix. The data does not name the vial of a mark:
// weapons take Komaki, armour Eldra, jewellery Rithva or Sevira (split as PoE2DB lists them).
function vialsOf(id: string, tags: string[]): string[] {
  if (tags.includes('ring'))
    return ['Bloodvial of Rithva'];

  if (tags.includes('belt'))
    return ['Bloodvial of Sevira'];

  if (tags.includes('amulet'))
    return [
      ...(/WarcrySkill|BlindOnWarcry|Impurty|SigilOfPower|Spellslinger|Unleash/u.test(id) ? ['Bloodvial of Rithva'] : []),
      ...(/Darkness|OpeningStrike|BloodGround|Impurty|Unleash/u.test(id) ? ['Bloodvial of Sevira'] : []),
    ];

  return tags.some(tag => /armour|body_armour|helmet|gloves|boots|shield|focus/u.test(tag)) ? ['Bloodvial of Eldra'] : ['Bloodvial of Komaki'];
}
// The league's currency that works on an item, with the game's own words for the mini card.
type Described = { name: string, properties?: { description?: string } };
const smithing = Object.entries(rawBases).filter(([id, base]) => /ConquerorsReforge(?!.*(?:VampireJewel$|Quest))/u.test(id) && base.release_state === 'released');
const smithingRu = await source<Record<string, Described>>('Russian/base_items.min.json');
const league = smithing.map(([, base]) => ({ name: base.name, art: artOf(base.visual_identity?.dds_file) }));
const leagueTexts = Object.fromEntries(smithing.map(([id, base]) => {
  const en = plain((base as Described).properties?.description ?? '').replaceAll('\n', ' ');

  return [base.name, { ru: smithingRu[id]?.name, kind: 'League', lines: [{ on: 'All', en, ru: plain(smithingRu[id]?.properties?.description ?? en).replaceAll('\n', ' ') }] }];
}));

const bloodmarks = Object.entries(mods).filter(([, mod]) => mod.domain === 'conquerors' && mod.text).flatMap(([id, mod]) => {
  const spawn = mod.spawn_weights.filter(entry => entry.weight > 0 && baseTags.has(entry.tag)).map(entry => entry.tag);

  return spawn.length ? [{ vials: vialsOf(id, spawn), level: mod.required_level, group: mod.groups[0] ?? id, text: plain(mod.text!), ru: ruText.get(mod), spawn }] : [];
});

const artFolder = new URL('../../../public/base-art/', import.meta.url);
await fsPromises.mkdir(artFolder, { recursive: true });
const have = new Set(await fsPromises.readdir(artFolder));

for (const [file, path] of pictures) {
  if (have.has(file))
    continue;

  const response = await fetch(`https://repoe-fork.github.io/poe2/${path}`);
  if (response.ok)
    await fsPromises.writeFile(new URL(file, artFolder), new Uint8Array(await response.arrayBuffer()));
  else
    console.warn(`no picture: ${path}`);
}

const checked = new Date().toISOString().slice(0, 10);
// What the mini card says about each augment, so no socketable opens an empty one.
const namesRu = await source<Record<string, { name: string }>>('Russian/base_items.min.json');
const russianNames = new Map(Object.entries(rawBases).map(([id, base]) => [base.name, namesRu[id]?.name]));
const texts = Object.fromEntries(augments.map(entry => [entry.name, {
  ru: russianNames.get(entry.name),
  kind: entry.kind,
  lines: entry.effects.filter(effect => effect.text).map(effect => ({ on: effect.on, en: effect.text, ru: effect.ru ?? effect.text })),
}]));
await fsPromises.writeFile('src/features/crafting/data/augment-texts.json', `${JSON.stringify({ ...texts, ...leagueTexts })}\n`);
// The export has a placeholder and slips of its own in a few lines. tests/craft-texts.test.ts lets no code through.
const mended: [string, string][] = [
  ['Legacy of Legacy of &lt;Utility Flask&gt;', "Grants one random Mage's Legacy: a permanent flask buff out of 14, as on Mageblood"],
  ['Наследие - Legacy of &lt;Utility Flask&gt;', 'Даёт одно случайное Наследие мага: постоянный эффект флакона, один из 14, как на поясе Mageblood'],
  ['Критические удары]', 'Критические удары'],
  ['Спасени от молнии', 'Спасение от молнии'],
  ['Выхывает срабатывание', 'Вызывает срабатывание'],
];
const unnamed = pool.map(({ affixName: _affixName, ...entry }) => entry);
const made = JSON.stringify({ checked, bases, mods: unnamed, essences, augments, vials: league, bloodmarks, grown });
const final = mended.reduce((text, [from, to]) => text.replaceAll(from, to), made);
const finalPool = (JSON.parse(final) as { mods: typeof unnamed }).mods;
await fsPromises.writeFile('src/features/crafting/data/craft-affixes.json', `${JSON.stringify({ source: 'https://repoe-fork.github.io/poe2/mods.json', checked, poolSignature: affixPoolSignature(finalPool), names: pool.map(entry => entry.affixName ?? '') })}\n`);
await fsPromises.writeFile('src/features/crafting/data/craft-sim.json', `${final}\n`);
console.log(`${bases.length} bases, ${pool.length} mods, ${essences.length} essences, ${augments.length} augments`);
