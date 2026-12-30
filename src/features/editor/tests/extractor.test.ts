import { extractItem, parseLookup } from '../../../shared/studio/extractor.ts';
import { previewDrop } from '../../../shared/studio/drop-preview.ts';
import { parseFilter } from '../../../filter/core/studio.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('Russian currency and stack size drive drop simulation', () => {
  const item = extractItem('Класс предмета: Валюта\r\nРедкость: Валюта\r\nСфера хаоса\r\n--------\r\nРазмер стопки: 3/20', []);
  assert.ok(item);
  assert.equal(item.base, 'Chaos Orb');
  assert.equal(item.sample.stack, 3);
  const { rules } = parseFilter('Show\nBaseType == "Chaos Orb"\nStackSize >= 3\nAreaLevel >= 66\nHide');
  assert.equal(previewDrop(rules, { ...item.sample, base: item.base, areaLevel: 80 }).rule.id, 1);
  assert.equal(previewDrop(rules, { ...item.sample, base: item.base, areaLevel: 50 }).rule.id, 2);
});

test('rare item uses base instead of generated name', () => {
  const item = extractItem('Item Class: Rings\nRarity: Rare\nDoom Loop\nIron Ring\n--------\nItem Level: 82\nQuality: +13%', []);
  assert.equal(item?.title, 'Doom Loop');
  assert.equal(item?.base, 'Iron Ring');
  assert.equal(item?.sample.itemLevel, 82);
  assert.equal(item?.sample.quality, 13);
});

test('magic bases, market tier suffixes and unrelated clipboard text', () => {
  const item = extractItem('Rarity: Magic\nBright Iron Ring of Fire\n--------', ['Ring', 'Iron Ring']);
  assert.equal(item?.base, 'Iron Ring');
  assert.deepEqual(parseLookup('орб хаоса тир D'), { name: 'chaos orb', tier: 'D' });
  assert.equal(extractItem('ordinary clipboard text', []), undefined);
});

test('search preserves Russian matches and recovers English keyboard input', () => {
  const { rules } = parseFilter('Show # Валюта\nBaseType == "Divine Orb"');
  assert.equal(parseLookup('Валюта', rules).name, 'валюта');
  assert.equal(parseLookup('Вшмшту Щки', rules).name, 'divine orb');
  assert.equal(parseLookup('Божественная сфера', rules).name, 'divine orb');
});

test('pasted item keeps its name and readable lines', () => {
  const item = extractItem('Item Class: Crossbows\nRarity: Magic\nElegant Crossbow of Acclaim\n--------\nItem Level: 81\n--------\n{ Suffix Modifier "of Acclaim" (Tier: 1) — Attack, Speed }\n18(17-19)% increased Attack Speed', ['Elegant Crossbow']);
  assert.equal(item?.name, 'Elegant Crossbow of Acclaim');
  assert.deepEqual(item?.lines.at(-1), { text: '18% increased Attack Speed', tier: '1' });
});

const bow = `Класс предмета: Луки
Редкость: Волшебный
Двойной лук
--------
Физический урон: 39-72
--------
Уровень предмета: 81
--------
{ Собственное свойство — Атака }
Атаки луком с +50% превосходящим шансом могут выпустить дополнительный снаряд
--------
Неопознано (2 уровень)`;

test('Russian unidentified magic bow matches the same rules as in the game', () => {
  const item = extractItem(bow, []);
  assert.equal(item?.base, 'Gemini Bow');
  assert.equal(item?.localBase, 'Двойной лук');
  assert.equal(item?.sample.itemClass, 'Bows');
  assert.equal(item?.sample.rarity, 'Magic');
  assert.equal(item?.sample.unidentifiedItemTier, 2);
  assert.equal(item?.sample.identified, false);
  const { rules } = parseFilter('Hide\nRarity Magic\nClass == "Bows"\nBaseType == "Gemini Bow"\nIdentified False\nUnidentifiedItemTier < 3');
  assert.equal(previewDrop(rules, { ...item.sample, base: item.base, areaLevel: 80 }).rule.id, 1);
});

test('Russian affixes, sockets and corruption', () => {
  const item = extractItem('Класс предмета: Луки\nРедкость: Волшебный\nПылающий двойной лук мастерства\n--------\nГнёзда: S S\n--------\nОсквернено', []);
  assert.equal(item?.base, 'Gemini Bow');
  assert.equal(item?.localBase, 'двойной лук');
  assert.equal(item?.sample.sockets, 2);
  assert.equal(item?.sample.corrupted, true);
});
