import type { ValidObject } from './schema/BaseRule.schema';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { armour } from './logic/armour';
import { books } from './logic/books';
import { generateManifest } from './logic/generateManifest';
import { goldGrow } from './logic/goldGrow';
import { omen } from './logic/omen';
import { reader } from './logic/reader';
import { socketable } from './logic/socketable';
import {
  mapClass,
  mapFontSize,
  mapMinimap,
  mapPlayerEffect,
  mapPlayerSound,
  mapRarity,
  mapState,
  mapType,
} from './schema';

// Function to map minimap to the corresponding line
function mapQuality(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  return `Quality ${enter}`;
}
function mapStackSize(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  return `StackSize ${enter}`;
}

// Function to map border to the corresponding line
function mapText(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  const rgbaMatch = enter.match(/rgba\((\d+), (\d+), (\d+), (\d+)\)/);
  if (!rgbaMatch) {
    throw new Error(`Invalid border format: ${enter}`);
  }
  const [, r, g, b, a] = rgbaMatch.map(Number);

  return `SetTextColor ${r} ${g} ${b} ${a === 1 ? 255 : a}`;
}

// Function to map border to the corresponding line
function mapBackground(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  const rgbaMatch = enter.match(/rgba\((\d+), (\d+), (\d+), (\d+)\)/);
  if (!rgbaMatch) {
    throw new Error(`Invalid border format: ${enter}`);
  }
  const [, r, g, b, a] = rgbaMatch.map(Number);

  return `SetBackgroundColor ${r} ${g} ${b} ${a === 1 ? 244 : a}`;
}

// Function to map border to the corresponding line
function mapBoarder(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  const rgbaMatch = enter.match(/rgba\((\d+), (\d+), (\d+), (\d+)\)/);
  if (!rgbaMatch) {
    throw new Error(`Invalid border format: ${enter}`);
  }
  const [, r, g, b, a] = rgbaMatch.map(Number);

  return `SetBorderColor ${r} ${g} ${b} ${a === 1 ? 255 : a}`;
}

function mapItemLevel(enter?: string): string | undefined {
  if (typeof enter !== 'string')
    return undefined;

  return `ItemLevel ${enter}`;
}

function mapIdentified(enter?: boolean): string | undefined {
  if (typeof enter !== 'boolean')
    return undefined;

  const bool_ = enter === true
    ? 'True'
    : 'False';

  return `Identified ${bool_}`;
}

// Function to generate content for a ValidObject
function generateContent(obj: ValidObject): string {
  const lines = [
    mapState(obj.state),
    mapClass(obj.class),
    mapRarity(obj.rarity),
    mapType(obj.type),
    mapText(obj.text),
    mapBoarder(obj.border),
    mapBackground(obj.background),
    mapPlayerEffect(obj.playerEffect),
    mapMinimap(obj.minimap),
    mapPlayerSound(obj.playerSound),
    mapFontSize(obj.fontSize),
    mapQuality(obj.quality),
    mapStackSize(obj.stackSize),
    mapItemLevel(obj.lvl),
    mapIdentified(obj.identified),
  ].filter(Boolean);

  return lines.join('\n');
}

function convertToFilter(list: ValidObject[]) {
  if (!Array.isArray(list))
    throw new Error('List is not an array');

  return list.map((f) => `${generateContent(f)}\n\n`).join('');
}

export async function itemFilter() {
  console.log('itemFilter', 'ready!');

  await generateManifest();

  const partOriginal = await fs.readFile(
    path.join(process.cwd(), 'itemFilter', 'originFilter.filter'),
    { encoding: 'utf-8' },
  );
  const partCurrency = convertToFilter(await reader());
  const partOmen = convertToFilter(await omen());
  const partSocketable = convertToFilter(await socketable());

  const partGoldGrow = convertToFilter(await goldGrow());
  const partArmour = convertToFilter(await armour());
  // Item Class: Sceptres
  // Rarity: Rare
  // Brood Spell
  // Stoic Sceptre
  // --------
  // Quality: +20% (augmented)
  // Spirit: 156 (augmented)
  // --------
  // Requirements:
  // Level: 72
  // Str: 50
  // Int: 128
  // --------
  // Item Level: 75
  // --------
  // 30% increased Spirit
  // +35 to maximum Mana
  // Allies in your Presence deal 43% increased Damage
  // Allies in your Presence deal 7 to 14 additional Attack Fire Damage
  // +3 to Level of all Minion Skills
  // +28 to Strength
  // Minions have 31% increased maximum Life

  // Item Class: Stackable Currency
  // Rarity: Currency
  // Flesh Catalyst
  // --------
  // Stack Size: 2/10
  // --------
  // Adds quality that enhances Life modifiers on a ring or amulet
  // Replaces other quality types
  // --------
  // Right click this item then left click a ring or amulet to apply it. The maximum quality is 20%.
  // Shift click to unstack.

  const custome = convertToFilter([
    {
      state: 'Show',
      class: 'Stackable Currency',
      type: ['Catalyst'],
      stackSize: '>= 2',
      fontSize: 'C',
      text: 'rgba(255, 255, 255, 1)',
      border: 'rgba(222, 100, 255, 155)',
      background: 'rgba(100, 15, 120, 1)',
    },
    {
      state: 'Show',
      class: 'Wands',
      rarity: ['Normal'],
      type: ['Attuned Wand', 'Siphoning Wand'],
      lvl: '>= 81',
      fontSize: 'D',
      border: 'rgba(249, 53, 97, 1)',
      background: 'rgba(0, 0, 0, 1)',
    },
    {
      state: 'Show',
      class: 'Ring',
      rarity: ['Normal'],
      type: ['Gold Ring'],
      lvl: '>= 40',
      fontSize: 'D',
      border: 'rgba(249, 53, 97, 1)',
      background: 'rgba(0, 0, 0, 1)',
    },
    {
      state: 'Show',
      class: 'Ring',
      rarity: ['Normal'],
      type: ['Sapphire Ring'],
      lvl: '>= 12',
      fontSize: 'D',
      border: 'rgba(249, 53, 97, 1)',
      background: 'rgba(0, 0, 0, 1)',
    },
    {
      state: 'Show',
      class: 'Belt',
      rarity: ['Normal'],
      type: ['Heavy Belt'],
      lvl: '>= 50',
      fontSize: 'D',
      border: 'rgba(249, 53, 97, 1)',
      background: 'rgba(0, 0, 0, 1)',
    },
    {
      state: 'Show',
      class: 'Amulet',
      rarity: ['Normal'],
      type: ['Stellar Amulet'],
      lvl: '>= 25',
      fontSize: 'D',
      border: 'rgba(249, 53, 97, 1)',
      background: 'rgba(0, 0, 0, 1)',
    },
    {
      state: 'Show',
      class: 'Tablet',
      type: ['Ritual Precursor Tablet'],
      fontSize: 'D',
      border: 'rgba(192, 148, 127, 1)',
      text: 'rgba(245, 129, 100, 1)',
      background: 'rgba(61, 72, 69, 1)',
      playerSound: 5,
      playerEffect: 'Orange',
      minimap: ['UpsideDownHouse', 'Orange', 'Small'],
    },
    {
      state: 'Show',
      class: 'Tablet',
      type: ['Overseer Precursor Tablet', 'Breach Precursor Tablet', 'Delirium Precursor Tablet', 'Expedition Precursor Tablet'],
      fontSize: 'D',
      border: 'rgba(192, 148, 127, 1)',
      text: 'rgba(245, 229, 233, 1)',
      background: 'rgba(61, 72, 69, 1)',
      playerSound: 5,
      playerEffect: 'Yellow',
      minimap: ['UpsideDownHouse', 'Yellow', 'Small'],
    },
    {
      state: 'Show',
      class: 'Tablet',
      type: ['Precursor Tablet'],
      fontSize: 'E',
      border: 'rgba(0, 0, 0, 0)',
      text: 'rgba(245, 229, 233, 1)',
      background: 'rgba(61, 72, 69, 1)',
      playerSound: 5,
      playerEffect: 'White',
      minimap: ['UpsideDownHouse', 'White', 'Small'],
    },
  ]);

  const replacerBaseCurrency = convertToFilter([
    {
      state: 'Show',
      class: 'Stackable Currency',
      type: ['Breach Splinter'],
      text: 'rgba(255, 255, 255, 1)',
      border: 'rgba(222, 100, 255, 155)',
      background: 'rgba(100, 15, 120, 1)',
      playerSound: 2,
      playerEffect: 'Purple',
      minimap: ['Circle', 'Purple', 'Small'],
      fontSize: 'C',
    },
    {
      state: 'Show',
      class: 'Stackable Currency',
      type: ['Vaal Orb'],
      text: 'rgba(0, 0, 0, 1)',
      border: 'rgba(0, 0, 0, 1)',
      background: 'rgba(197, 28, 33, 1)',
      playerSound: 2,
      playerEffect: 'Red',
      minimap: ['Circle', 'Red', 'Small'],
      fontSize: 'B',
    },
    {
      state: 'Show',
      class: 'Stackable Currency',
      type: ['Simulacrum Splinter'],
      text: 'rgba(205, 209, 227, 1)',
      border: 'rgba(152, 157, 167, 1)',
      background: 'rgba(21, 32, 50, 1)',
      playerSound: 2,
      playerEffect: 'Grey',
      minimap: ['Circle', 'Grey', 'Small'],
      fontSize: 'B',
    },
  ]);

  const partBooks = convertToFilter(books());

  const partQuest = convertToFilter([
    {
      state: 'Show',
      class: 'Any',
      type: ['Bronze Key', 'Silver Key', 'Gold Key'],
      text: 'rgba(75, 230, 55, 1)',
      border: 'rgba(75, 230, 55, 1)',
      background: 'rgba(0, 0, 0, 1)',
      fontSize: 'B',
      playerSound: 2,
      playerEffect: 'Green',
      minimap: ['Pentagon', 'Green', 'Small'],
    },
  ]);
  // Item Class: Body Armours
  // Rarity: Normal
  // Superior Advanced Steel Plate
  // --------
  // [Quality]: +6% (augmented)
  // [Armour]: 339 (augmented)
  // --------
  // Requirements:
  // Level: 55
  // [Strength|Str]: 113 (unmet)
  // --------
  // Item Level: 62

  // Объединение содержимого двух файлов
  const combinedContent = [
    custome,
    replacerBaseCurrency,
    partBooks,
    partCurrency,
    partSocketable,
    partOmen,
    partArmour,
    partQuest,
    partGoldGrow,
    partOriginal,
  ].join('\n');

  // Запись объединенного содержимого в новый файл
  await fs.writeFile(
    path.join(
      'c:/Users/Mirajana/OneDrive/Documenten/My Games/Path of Exile 2/',
      'let_me_in.filter',
    ),
    combinedContent,
    { encoding: 'utf-8' },
  );
}
itemFilter().catch(console.error);
