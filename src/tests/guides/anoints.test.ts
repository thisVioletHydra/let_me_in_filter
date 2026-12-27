import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';
import { amulets, categories, emotions, findPassives, inCategory, instilled, passives } from '../../studio/guides/anoints.ts';

test('every mix gives one passive and the slot order matters', () => {
  assert.equal(new Set(passives.map((passive) => passive.mix.join())).size, passives.length);
  assert.equal(instilled([0, 0, 0])?.name, 'Insulated Treads');
  assert.notEqual(instilled([0, 0, 1])?.name, instilled([1, 0, 0])?.name);
  assert.equal(instilled([-1, 0, 0]), undefined);
});

test('search reads names, stats in both languages and emotions', () => {
  assert.ok(findPassives('утепленные ботинки').some((passive) => passive.name === 'Insulated Treads'));
  assert.ok(findPassives('armour evasion').length > 0);
  assert.ok(findPassives('contempt').every((passive) => passive.mix.some((index) => emotions[index].name.includes('Contempt'))));
});

test('every passive is in some category and every category has passives', () => {
  for (const passive of passives)
    assert.ok(categories.some((category) => inCategory(passive, category)), passive.name);
  for (const category of categories)
    assert.ok(passives.some((passive) => inCategory(passive, category)), category);
});

test('every picture is in the repository', async () => {
  const files = new Set(await fsPromises.readdir(new URL('../../../public/anoint-icons/', import.meta.url)));
  for (const { icon } of [...emotions, ...passives, ...amulets])
    assert.ok(files.has(icon), icon);
});
