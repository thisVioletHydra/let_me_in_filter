import type { CraftData } from '../sim/data.ts';

import { apply } from '../sim/engine.ts';
import { affixLimit, craftedLimit, newItem, pool } from '../sim/item.ts';
import { shelf } from '../sim/shelf.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import json from '../data/craft-sim.json' with { type: 'json' };

const data = json as unknown as CraftData;
const names = ["Astrid's Creativity", "Serle's Triumph", "Cadigan's Epiphany", "Katla's Gloom", "Vorana's Carnage", "Thrud's Might", "Kolr's Hunt", "Medved's Tending", "Uhtred's Sidereus", "Aldur's Legacy", 'Betrayal of Aldur', 'Breath of Aldur', 'Passion of Aldur', 'Ire of Aldur', 'Raven-Touched Shard'];
const gloves = () => ({ ...newItem(data.bases.find(base => base.cls === 'Gloves')!, 82), sockets: [null, null] as (string | null)[] });
const morph = (name: string) => /морф[‐‑– -]?крафт/iu.test(name);

void test('all verified structural augments belong to the searchable morph group exactly once', () => {
  const groups = shelf(data, 'Gloves');

  for (const name of names) {
    const matches = groups.filter(group => [...group.list, ...group.hidden ?? []].includes(name));

    assert.equal(matches.length, 1, name);
    assert.ok(morph(matches[0]!.name), name);
  }
});

void test('morph selector separates glove operations from wrong-class results and ordinary runes', () => {
  const groups = shelf(data, 'Gloves');
  const group = groups.find(entry => morph(entry.name));

  assert.ok(group);

  for (const name of ["Astrid's Creativity", "Cadigan's Epiphany", "Katla's Gloom"])
    assert.ok(group.list.includes(name), name);

  assert.ok(!group.list.includes("Uhtred's Sidereus"));
  assert.ok(group.hidden?.includes("Uhtred's Sidereus"));
  assert.ok(group.off?.["Uhtred's Sidereus"]);
  assert.ok(groups.find(entry => entry.name === 'Руны')?.list.includes('Iron Rune'));
  assert.ok(!group.list.includes('Iron Rune'));
  assert.ok(!groups.some(entry => [...entry.list, ...entry.hidden ?? []].includes('Vision Rune')));
});

void test('Cadigan either destroys every augment socket or declines without consuming anything', () => {
  const item = gloves();
  item.sockets[1] = 'Iron Rune';
  const result = apply(data, item, "Cadigan's Epiphany");

  if (result.ok)
    assert.equal(result.item.sockets.length, 0, 'leaving augment sockets intact is not jewel conversion');
  else {
    assert.deepEqual(result.item, item);
    assert.deepEqual(result.used, []);
    assert.ok(result.message);
  }
});

void test('Aldur’s Legacy cannot destroy ordinary gloves or occupy their socket', () => {
  const item = gloves();
  const result = apply(data, item, "Aldur's Legacy");

  assert.equal(result.ok, false);
  assert.deepEqual(result.item, item);
  assert.deepEqual(result.used, []);
});

void test('Katla opens additional rolls only if modelled, never replaces the normal glove pool', () => {
  const item = { ...gloves(), rarity: 'rare' as const };
  const result = apply(data, item, "Katla's Gloom");

  if (!result.ok) {
    assert.deepEqual(result.item, item);
    assert.deepEqual(result.used, []);

    return;
  }

  const before = new Set(pool(data, item).map(mod => mod.text));
  const after = new Set(pool(data, result.item).map(mod => mod.text));
  assert.ok([...after].some(text => !before.has(text)), 'there must be newly eligible modifiers');
  assert.ok([...before].every(text => after.has(text)), 'ordinary rolls must remain eligible');
});

void test('Serle adds one suffix without taking a prefix, or is refused without spending', () => {
  const item = { ...gloves(), rarity: 'rare' as const };
  const result = apply(data, item, "Serle's Triumph");

  if (result.ok) {
    assert.equal(affixLimit(result.item, 's'), 4);
    assert.equal(affixLimit(result.item, 'p'), 3);
  } else {
    assert.deepEqual(result.item, item);
    assert.deepEqual(result.used, []);
  }
});

void test('Astrid grants a crafted slot, not an extra prefix or suffix', () => {
  const item = { ...gloves(), rarity: 'rare' as const };
  const result = apply(data, item, "Astrid's Creativity");

  assert.equal(result.ok, true);
  assert.equal(craftedLimit(result.item), 2);
  assert.equal(affixLimit(result.item, 's'), 3);
  assert.equal(affixLimit(result.item, 'p'), 3);
  assert.equal(apply(data, result.item, "Astrid's Creativity", [], () => 0, 1).ok, false);
});

void test('wrong-class morph is not actionable even if found by search', () => {
  const item = gloves();
  const result = apply(data, item, "Uhtred's Sidereus");

  assert.equal(result.ok, false);
  assert.deepEqual(result.item, item);
  assert.deepEqual(result.used, []);
});

void test('patch 0.5.4 blocks Astrid and Serle on corrupted items without banning all augment socketing', () => {
  const item = { ...gloves(), corrupted: true };

  for (const name of ["Astrid's Creativity", "Serle's Triumph"]) {
    const result = apply(data, item, name);

    assert.equal(result.ok, false, name);
    assert.deepEqual(result.item, item);
    assert.deepEqual(result.used, []);
  }

  assert.equal(apply(data, item, 'Iron Rune').ok, true);
});
