import type { CraftData } from '../sim/data.ts';

import { armours, augmentEffect, casterWeapons, fits, martial } from '../sim/data.ts';
import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';
import { essenceFolders, qualityFolders } from '../essence-folders.ts';
import { parseItem } from '../sim/paste.ts';
import { shelf } from '../sim/shelf.ts';
import { itemStats } from '../sim/stats.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import json from '../data/craft-sim.json' with { type: 'json' };

const data = json as unknown as CraftData;
const base = (name: string) => data.bases.find(entry => entry.name === name)!;

// GGG 1.0.0: Vision Runes are no longer obtainable; Legacy of Kingsguard is disabled.
// https://pathofexile2.com/community/post/683
const retiredRunes = ['Lesser Vision Rune', 'Vision Rune', 'Greater Vision Rune', 'Perfect Vision Rune', 'Legacy of Kingsguard'];

void nodeTest('new crafts omit retired runes from normal, unique and searchable shelves', () => {
  const armour = { ...newItem(data.bases.find(entry => entry.cls === 'Body Armour')!, 82), sockets: [null] };

  for (const item of [armour, { ...armour, rarity: 'unique' as const }]) {
    const groups = shelf(data, item.base.cls, item);
    const names = groups.flatMap(group => [...group.list, ...group.hidden ?? [], ...Object.keys(group.off ?? {})]);

    for (const name of retiredRunes)
      assert.ok(!names.includes(name), name);

    assert.ok(groups.find(group => group.name === 'Руны')?.list.includes('Greater Mind Rune'));
    assert.ok(groups.find(group => group.name === 'Ядра душ')?.list.length);
  }
});

void nodeTest('direct socket actions cannot add retired runes, but an existing legacy line is readable', () => {
  const item = { ...newItem(data.bases.find(entry => entry.cls === 'Body Armour')!, 82), sockets: [null] };

  for (const name of retiredRunes) {
    const result = apply(data, item, name);
    assert.equal(result.ok, false, name);
    assert.deepEqual(result.item.sockets, [null]);
    assert.deepEqual(result.used, []);
  }

  assert.match(augmentEffect(data.augments.find(entry => entry.name === 'Greater Vision Rune'), item.base.cls)?.text ?? '', /16% increased Life and Mana Recovery from Flasks/u);
  const active = apply(data, item, 'Greater Mind Rune');
  assert.ok(active.ok);
  assert.deepEqual(active.item.sockets, ['Greater Mind Rune']);
});

void nodeTest('a pasted legacy armour retains its socketed Greater Vision Rune and flask effect', () => {
  const pasted = parseItem(data, [
    'Item Class: Body Armours',
    'Rarity: Rare',
    'Legacy Vest',
    'Rusted Cuirass',
    '--------',
    'Sockets: S',
    'Item Level: 82',
    '--------',
    '16% increased Life and Mana Recovery from Flasks (rune)',
  ].join('\n'));

  assert.notEqual(typeof pasted, 'string');
  if (typeof pasted === 'string') assert.fail(pasted);

  assert.deepEqual(pasted.unknown, []);
  assert.deepEqual(pasted.item.sockets.filter(Boolean), ['Greater Vision Rune']);
  const rune = data.augments.find(entry => entry.name === pasted.item.sockets[0]);

  assert.equal(augmentEffect(rune, pasted.item.base.cls)?.text, '16% increased Life and Mana Recovery from Flasks');
});

void nodeTest('every augment offered for an item class has a line to show on the card', () => {
  for (const cls of [...martial, ...armours, ...casterWeapons]) {
    const offered = shelf(data, cls).filter(group => !['Сферы', 'Эссенции', 'Сплавы', 'Кровь и железо', 'Качество'].includes(group.name)).flatMap(group => group.list);

    for (const name of offered)
      assert.ok(augmentEffect(data.augments.find(entry => entry.name === name), cls)?.text, `${name} on ${cls}`);

    // Every currently obtainable augment with an effect belongs on the shelf. Historical effects still exist.
    for (const entry of data.augments.filter(augment => !retiredRunes.includes(augment.name) && augment.effects.some(effect => effect.text && fits(effect.on, cls))))
      assert.ok(offered.includes(entry.name), `${entry.name} missing for ${cls}`);
  }
});

void nodeTest('a rune with a line for all equipment shows it next to its other lines', () => {
  assert.equal(augmentEffect(data.augments.find(entry => entry.name === 'Adept Rune'), 'Body Armour')?.text, '+9 to Dexterity');
});

void nodeTest('bases keep their implicits: granted skills and built-in elemental damage', () => {
  // Golden Shield is the one shield the game gives no skill.
  for (const entry of data.bases.filter(item => (item.cls === 'Shield' || item.cls === 'Buckler') && item.name !== 'Golden Shield'))
    assert.ok(entry.implicits.some(line => line.startsWith('Grants Skill')), entry.name);

  assert.ok(base('Crimson Amulet').implicits.length);
  const staff = itemStats(data, newItem(base('Crackling Quarterstaff'), 82));
  assert.ok(staff?.kind === 'weapon' && staff.damage.some(entry => entry.type === 'Lightning'));
});

void nodeTest('essences for other equipment are off the list, the search still has them with the reason', () => {
  const essences = (cls: string) => shelf(data, cls).find(group => group.name === 'Эссенции')!;
  assert.ok(!essences('Boots').list.includes('Essence of the Breach'));
  assert.match(essences('Boots').off!['Essence of the Breach']!, /Jewellery/u);
  const alloys = shelf(data, 'Boots').find(group => group.name === 'Сплавы')!;
  assert.equal(essences('Boots').list.length + essences('Boots').hidden!.length + alloys.list.length + alloys.hidden!.length, data.essences.length);
  assert.ok(!essences('Ring').list.some(name => name.endsWith(' Alloy')));
  assert.ok(essences('Ring').list.includes('Essence of the Breach'));
  const body = essences('Ring').list.filter(name => name.endsWith('Essence of the Body'));
  assert.deepEqual(essences('Ring').list.slice(essences('Ring').list.indexOf(body[0]!), essences('Ring').list.indexOf(body[0]!) + body.length), body);
});
void nodeTest('only what fits the kind of item is on the shelf, the search keeps the rest', () => {
  const group = (cls: string, name: string) => shelf(data, cls).find(entry => entry.name === name)!;
  const ring = group('Ring', 'Кровь и железо');
  assert.deepEqual(ring.list, ['Sanguar Oil', 'Vermilion Gold', 'Auric Gold', 'Eternal Gold', 'Bloodvial of Rithva']);
  assert.match(ring.off!['Crimson Iron']!, /Bow/u);
  assert.deepEqual(group('Ring', 'Руны').list, []);
  assert.ok(group('Boots', 'Руны').list.length);
  assert.ok(!group('Wand', 'Сферы').list.includes('Blazing Flux'));
  assert.ok(group('Ring', 'Сферы').list.includes('Blazing Flux'));

  for (const name of [...ring.list, ...ring.hidden!])
    assert.ok(data.vials.some(vial => vial.name === name), name);
});

void nodeTest('every essence on the shelf stands in exactly one folder', () => {
  const names = shelf(data, 'Ring').find(group => group.name === 'Эссенции')!.list;
  const placed = essenceFolders(names).flatMap(folder => folder.rows.flat());
  assert.deepEqual([...placed].sort(), [...names].sort());
});

void nodeTest('every catalyst has a folder of its own meaning', () => {
  const names = shelf(data, 'Ring').find(group => group.name === 'Качество')!.list;
  const folders = qualityFolders(names);
  assert.deepEqual(folders.flatMap(folder => folder.rows.flat()).sort(), [...names].sort());
  assert.deepEqual(folders.find(folder => folder.name === 'Качество')!.rows.flat(), ['Vaal Catalysing Infuser']);
});
