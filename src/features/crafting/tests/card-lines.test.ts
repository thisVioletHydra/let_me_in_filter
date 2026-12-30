import assert from 'node:assert/strict';
import nodeTest from 'node:test';

import json from '../data/craft-sim.json' with { type: 'json' };
import { armours, augmentEffect, casterWeapons, fits, martial } from '../sim/data.ts';
import type { CraftData } from '../sim/data.ts';
import { newItem } from '../sim/item.ts';
import { shelf } from '../sim/shelf.ts';
import { itemStats } from '../sim/stats.ts';

const data = json as unknown as CraftData;
const base = (name: string) => data.bases.find(entry => entry.name === name)!;

void nodeTest('every augment offered for an item class has a line to show on the card', () => {
  for (const cls of [...martial, ...armours, ...casterWeapons]) {
    const offered = shelf(data, cls).filter(group => !['Сферы', 'Эссенции', 'Кровь и железо', 'Качество'].includes(group.name)).flatMap(group => group.list);
    for (const name of offered)
      assert.ok(augmentEffect(data.augments.find(entry => entry.name === name), cls)?.text, `${name} on ${cls}`);

    // Nothing that has a line for this class is left off the shelf.
    for (const entry of data.augments.filter(augment => augment.effects.some(effect => effect.text && fits(effect.on, cls))))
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

void nodeTest('essences for other equipment stay on the shelf, dimmed with the reason', () => {
  const essences = (cls: string) => shelf(data, cls).find(group => group.name === 'Эссенции')!;
  assert.equal(essences('Boots').list.length, data.essences.length);
  assert.match(essences('Boots').off!['Essence of the Breach']!, /Jewellery/u);
  assert.equal(essences('Ring').off!['Essence of the Breach'], undefined);
});
